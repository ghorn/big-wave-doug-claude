// The cameras of the game. They follow a pose, not a wave, and keep clear of the water by asking the ocean where it is, so they work on any wave and on none.
// The views he rides by are in two files: shots.js for a surfboard on a wave, views-foil.js for what flies. What is here follows the rider for them, serves what they need, and takes over where they give up: in the tube over his shoulder, after a fall, on open water without a foil. Its own names: side, from ahead on the shore side, and chase, from behind; views.js has a few more that the ride no longer offers. No garbage per frame.
import { CONTACT } from '../field.js'; import { Views, MORE } from './views.js'; import { Shots, SHOTS, INSIDE } from './shots.js'; import { FoilViews, FOILED } from './views-foil.js'; import { Rest, homeward } from './rest.js'; import { aimAt } from '../life/plunge.js'; import { seenAt } from './giveway.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, ease = (dt, tc) => 1 - Math.exp(-dt / tc), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, f) => a + (b - a) * f, S = CONTACT.stride;
export const VIEWS = { front: 'Front', wide: 'Wide', shoulder: 'Over the shoulder', close: 'Close', with: 'With the swell', against: 'Against the swell' }; // all there are while he rides, in the order of the button
const ONCE = { chase: 'shoulder', side: 'front', above: 'wide', eyes: 'shoulder', ski: 'front', channel: 'wide', free: 'front' }, BOARD = ['front', 'wide', 'shoulder', 'close'], WINGS = Object.keys(FOILED), FLAT = WINGS.filter(k => k !== 'with' && k !== 'against'), BACK = new Set(['front', 'wide', 'close', 'against', 'side', 'ski', 'channel']);
const BREAKING = [...BOARD, ...WINGS.filter(k => !BOARD.includes(k))];
export const viewsFor = ({ kind = 'surf', open = false, calm = false } = {}) => kind === 'surf' ? BOARD : calm ? FLAT : open ? WINGS : BREAKING; // those that this gear has; on flat water there is no swell to look along
// Keep the old keys for surfing (also read by the kayak) and open water on foils.
// Seed the other water once from the previous shared choice.
export const viewSlot = (kind, open) => kind === 'surf' ? open ? 'surf.open' : kind : open ? kind : kind + '.break';
export function splitViews(saved) {
  const views = { ...saved };
  for (const kind of ['surf', 'surffoil', 'wing']) views[viewSlot(kind, kind === 'surf')] ??= views[kind] || '';
  return views;
}
export const viewOf = (name, now) => {
  const list = viewsFor(now), k = list.includes(name) ? name : ONCE[name];
  if (list.includes(k)) return k;
  // A surf foil has no sail in the shot. Keep room to see the water
  // under the foil, the next swell and the takeoff in the same frame.
  if (now?.kind === 'surffoil') return 'wide';
  return list === BOARD ? list[0] : 'shoulder';
};
export const backward = name => BACK.has(name); // it looks back at him: his left is on the right
const FAR = { wide: { back: 2, out: 0.9, up: 1.6, rise: 0.35 }, above: { back: 0.6, out: 0.35, up: 1, rise: 0.9, lift: 5.5 }, shoulder: { back: 0.52, out: 0, up: 0.75, rise: 0, low: 0.2 } }; // of the usual distance and height; out and rise: more of them, in heights of the wave; lift: metres; low: upright, how far he stands above the usual height in the picture, by half its height, clear of the thumbs
const MAN = { least: 0.13, high: 1.45 }; // he takes at least this share of the height of the picture, whatever the distance, except in the wide view: the lens grows longer for it. high: metres from his board to his head as he crouches; from above it is his whole outline, board and all, that counts
const SWING = [0, 0.35, 0.7, 1.1, 1.5, 1.9, 2.3, 2.7, 3.1];
const ROUND = [[1, 0], [1, 10], [0.5, 0]].flatMap(([r, up]) => SWING.flatMap(q => (q ? [q, -q] : [0]).map(g => [r, g, up]))), TRIES = 1; // after a fall: the places round him from which he may be seen, the smallest turn first, far ones first, then from so many metres over him, for from up there he is often seen over the white water and the falling lip when nothing beside them shows him, then near ones; so many are tried in a frame, as each asks for the water at some 30 points and all at once would hold the picture up
export const WALL = { out: 0.1, eye: 1.1, low: 1, pan: 0.42 }; // the view from the side on a wave: a little farther out in front of it, by this share of its height; the eye so many metres over the water there, and how much of the way down to that it goes. Low, the lip behind him stands against the sky; on the biggest waves the higher eye shows more of the wall, so there it stays up. pan: how far off the middle he may stand, as a share of half the width, to let the breaking lip into a narrow picture
export const STAND = { near: [7.5, 10.5], far: 32, up: 0.1, right: [0.55, 1.1], pan: 0.18, out: 0.42, turn: [-0.4, 1.25], crown: 0.15, man: 0.115 }; // the view from the side on an upright screen, which is a slot: the eye stands where he and the breaking part lie one behind the other, so that both fit. near: metres off on a small and on a tall wave; far: metres off when a huge wave breaks a long way behind him, with a long lens, or that is a speck behind his back; up: height of the eye there over his head, by its distance; right: how far beside him the breaking part stands, by half the width, close behind him and far behind him; pan: as WALL.pan, while that part is far behind him, so that the nose of his board stays in the picture; out: how far out in front of the wave it stands while nothing breaks near enough to matter, radians; turn: between which angles it may; crown: how much further out when he is on top of the wave; man: as MAN.least, for the long lens
export const HUGE = { far: 10, eye: 2, rise: 0.6 }; // the same as in FRAME for the biggest waves: nearer, or he is a speck there, and higher, so that he stands on the face and not behind its edge
export const FRAME = { ahead: 5, far: 15, fill: 0.84, man: 0.55, low: 0.42, turn: [0.38, 0.6], eye: 1.25, rise: 0.36 }; // the picture on a wave: metres of its face ahead of him that belong in it; metres off at most; share of the width that crest, rider and those metres may take; how far off the middle he may stand, and how far below it; how much it looks at the face rather than along it, on a wide and on a tall screen; height of the eye over the water where it stands, and how far from there up to the usual height: low enough that the crest stands against the sky, high enough that he stands on the face and not on its edge
const NOSE = { long: 1.45, edge: 0.86, lip: 0.4 }; // upright: metres from the middle of the longest board to its nose; how far off the middle of the picture that may stand, as a share of half the width; and how far off the breaking part, which comes first
const SAIL = { half: 1.75, front: 1, back: -1.05, tip: -0.4, low: 0.2 }; // upright, with the hand wing: metres from its middle to the tips, the leading edge and the trailing edge, and how far back the tips lie; low: how far he stands above the usual height in the picture, as a share of half its height, for both thumbs lie below
const WORD = { tall: 2.5, secs: 0.7, wait: 0.03, tries: 2, calm: 0.25, ahead: 0.3 }; // while the word is up the world runs at a quarter of its speed, and so do these clocks, in s of the ride: how long that is; how long he may be hidden before it looks for a better place, how many places it asks for in a frame, and how long it stays there at least; a place is taken when he is seen from it that much later too, for the wave runs on. tall: when the breaking part of a wave taller than this has run past him before he falls, the splash is all round him, and an eye beside him sees nothing but grey: it goes up over the splash at once
const OVER = { off: 6.7, up: 4 }; // after a fall: metres off and up, 7 to 9 m away and looking 25 to 35 degrees down on to the water over him, near enough to see him come up
const SLIDE = 0.35; // a leap of more than so many metres in a frame is no movement of his; from more than 7 m off, more
// half: m to each side of him that is to be clear; gap: so much free width between the pads, by half the picture, and he goes aside, with less he goes up; high: no higher than this; secs: how long it takes
const OFF = { half: 0.9, gap: 0.8, high: 0.8, secs: 0.45, soft: 0.16 }; // soft: from so far off the plots, by half the picture, they begin to push him away
const BODY = { up: 1.1, low: 1.15, foil: 1.75, wing: 3.3 }; // m from his middle: to the top of his head and the water under him, on a foil, and to the tip of a wing
const RISE = { up: 1.9, from: 0.3, to: 0.14, secs: 0.5 }; // where the ski would stand before him the eye rises and looks over the driver: m; rad between the two as the eye sees them, where that begins and where it is whole; s
const LINGER = 0.45, LEAP = 1.5; // s after a fall; m in one picture
const LINE = 0.75; // behind the ski: share of the ski's own way in where the eye looks from, the rest is the rope
const TOW = { on: -1.5, side: 3.3, up: 1.5, lens: 54, put: 0.2, shore: 0.2, high: 0.12 }; // on, side, up: m from the ski, ahead of it, beside it and over it: at its shoulder, for ahead of it the ski took half the picture and he was small behind it; put: how far left of the middle he stands, for pad and buttons are on the right; shore: so far to the shore of him it stays, m for each m along the wave; high: how high he stands in the picture, as a share of half its height
const CLEAR = 0.55, ROOF = 0.4; // metres kept to the water below and to a roof above
// Moves this[k] to where it should be without a kink, and remembers how fast it goes (this.go): the first step of a plain easing is its fastest, and in a view that is a jerk. T: about how long it takes, s; fast: at most so much a second.
const NEARBY = 12; // m: into the tube the eye glides only from as near as this. From farther off it would have to race in under the lip, 30 m and more in a second, and water often comes between on the way: there it cuts, once and at once
const JOIN = 1.5, SWIFT = 45; // seconds from one view into the next; and after a ride no faster than about so many m/s on the way: from far off it takes up to twice as long
const glide = (o, k, to, dt, T, fast = 1e9) => { const go = o.go; if (o.fresh || !(dt > 0)) { if (o.fresh) { o[k] = to; go[k] = 0; } return; } const w = 2 / T, d = o[k] - to, v = go[k] || 0, e = Math.exp(-w * dt), q = v + w * d; o[k] = to + (d + q * dt) * e; go[k] = clamp((v - w * q * dt) * e, -fast, fast); };
const HEAD = (e, a) => { e[0] = a[0]; e[1] = a[1] + 0.55; e[2] = a[2]; return e; };
// Make a small airborne rider legible in the two distant shots. This is
// a lens correction after composition. The eye stays above the same water.
// Preserve his screen position while narrowing the lens, leaving room for
// the loose board. Time is in simulation seconds, so pause holds the lens.
export class FlightLens {
  zoom = 1;
  rate = 0;
  out = { eye: [0, 0, 0], target: [0, 0, 0], fov: 60, near: 0.12, roll: 0, dry: true };
  reset() { this.zoom = 1; this.rate = 0; }
  frame(c, s, dt, aspect) {
    if (!s.flight && this.zoom === 1) return c;
    const e = c.eye, m = s.at || s.pose.rider.com;
    const d = m.map((v, i) => v - e[i]), look = c.target.map((v, i) => v - e[i]);
    const a = seenAt(d, look, c.fov, aspect, c.roll);
    if (!a) { this.reset(); return c; }
    const vh = Math.tan(c.fov * Math.PI / 360);
    let want = 1;
    if (s.flight && !(s.tube > 0.3)) {
      // Aim for 15% of frame height at full stretch. A coiled rider
      // getting smaller must never cause a second zoom.
      const half = vh * Math.hypot(...d), b = s.pose.board.p.map((v, i) => v - e[i]);
      const board = seenAt(b, look, c.fov, aspect, c.roll);
      if (board) {
        const radius = 1.5 / Math.max(0.01, vh * Math.hypot(...b));
        const x = (0.94 - Math.abs(a[0])) / (Math.abs(board[0] - a[0]) + radius / aspect);
        const y = (0.92 - Math.abs(a[1])) / (Math.abs(board[1] - a[1]) + radius);
        want = Math.max(1, Math.min(2.25, 0.15 * half / 0.875, x, y));
      }
    }
    // Critically damp log magnification. Small skips above the water
    // hardly tighten the frame. On entry unwind through the same lens.
    if (dt > 0) {
      const w = s.flight ? 10 : 7, decay = Math.exp(-w * dt);
      const x = Math.log(this.zoom / want), k = this.rate + w * x;
      this.rate = (this.rate - w * k * dt) * decay;
      this.zoom = want * Math.exp((x + k * dt) * decay);
      if (this.zoom < 1.001 && want === 1) { this.reset(); return c; }
    }
    if (this.zoom <= 1) return c;
    const out = this.out, len = Math.hypot(...look);
    out.fov = 360 / Math.PI * Math.atan(vh / this.zoom);
    aimAt(d, a[0], a[1], out.fov, aspect, c.roll, out.target);
    for (let i = 0; i < 3; i++) {
      out.eye[i] = e[i];
      out.target[i] = e[i] + out.target[i] * len;
    }
    out.roll = c.roll; out.near = c.near; out.dry = c.dry; out.placed = c.placed;
    return out;
  }
}

export class PlayCamera {
  airborne;
  constructor(field) {
    this.field = field; this.name = 'chase'; this.cam = { eye: [0, 5, 0], target: [1, 0, 0], fov: 60, roll: 0, near: 0.12, dry: true };
    this.a = [0, 0, 0]; this.v = [0, 0, 0]; this.last = [0, 0, 0]; this.pv = [0, 0, 0]; this.yaw = 0; this.side = 1; this.k = 1; this.lift = 0; this.away = 0; this.bank = 0; this.open = 0; this.swing = this.goal = this.turnNo = this.blind = this.outside = 0; this.found = 1; this.big = this.near = 0; this.pace = 1; this.gone = 8; this.try = [0, 0, 0]; this.from = [0, 0, 0]; this.arm = [0, 0, 0]; this.look = [0, 0, 0]; this.want = [0, 0, 0]; this.tried = this.nigh = this.over = this.dist = this.dip = this.dipNo = this.lo = this.hi = 0; this.W = { brief: true }; this.pt = new Float64Array(12); this.out = new Float64Array(S * 4); this.e = [0, 0, 0]; this.fresh = true; this.pan = this.az = this.far = this.crown = this.rise = this.floor = 0; this.then = [0, 0, 0]; this.rest = [0, 0, 0]; this.since = this.asks = 0; this.foam = false; this.sail = 0; this.sill = this.sillTo = this.riseTo = 0; this.go = {}; this.slip = [0, 0, 0]; this.stay = [0, 0, 0]; this.slid = 0; this.stand = 1; this.zoom = 1; this.views = new Views(this); this.shots = new Shots(this); this.foiled = new FoilViews(this); this.shown = '';
  }
  use(field) { this.field = field; }
  // Highest water at (x, z), and whether a point has air around it.
  top(x, z, t) { const p = this.pt; p[0] = x; p[1] = 1e3; p[2] = z; if (this.field.tops) return this.field.tops(p, t, this.out, 1)[0]; this.field.contactMany(p, t, this.out, 1); return this.out[0]; }
  roof(x, y, z, t) { if (this.field.roofAt) return this.field.roofAt(x, y, z, t); const p = this.pt; p[0] = x; p[1] = y; p[2] = z; this.field.contactMany(p, t, this.out, 1, 0); return this.out[CONTACT.roof]; } // height of the lip over that place, more than 1e3 where there is none
  clear(x, y, z, t, room = CLEAR) {
    const w = this.field.water(x, y, z, t, this.W); if (!w.air || -w.depth < room) return false; const roof = this.roof(x, y, z, t); if (roof > y && (roof - y < ROOF || !this.tubed && roof < 1e3)) return false; // under the lip only with him, or the next moment it falls between them
    return y - this.field.bottom(x, z) > 0.8;
  }
  // The longest share of the arm, from the rider's head outward, that stays in the air. The steps are some 14 cm, because a falling lip is thin.
  // 0 when there is no such place. Only the eye itself needs room around it.
  reach(head, arm, t) {
    const w = this.W; let k = 0; for (let i = 0; i <= 36; i++) { const f = 0.1 + 0.025 * i, x = head[0] + arm[0] * f, y = head[1] + arm[1] * f - 0.3 * (1 - f), z = head[2] + arm[2] * f; if (!this.field.water(x, y, z, t, w).air) return k; if (i > 11 && i % 6 === 0 && this.clear(x, y, z, t, i === 36 ? CLEAR + 0.25 : 0.35)) k = f; } return k;
  }
  // After a fall: does nothing but air lie between the eye and him? He counts as seen when the water over him is. Held down deep there is nothing to find: it waits where it is.
  // half: 0 or 1, every second place of the line only, 2: all. In plain sight one half in one picture and the other in the next are enough, and none of them pays for all; whoever was hidden is asked for in full until he is seen again, or the view would go to and fro.
  sees(x, y, z, p, t, half = 2) { const w = this.field.water(p[0], p[1], p[2], t, this.W); if (!w.air && w.depth > 1.5) return true; const h = p[1] + (w.air ? 0.2 : w.depth + 0.15); for (let i = half === 1 ? 2 : 1, by = half > 1 ? 1 : 2; i < 32; i += by) { const f = i / 32; if (!this.field.water(x + (p[0] - x) * f, y + (h - y) * f, z + (p[2] - z) * f, t, this.W).air) return false; } return true; }
  // The arm turned about the upright by q, and lower the further it turns.
  turn(q, to) { const a = this.from, c = Math.cos(q), s = Math.sin(q); to[0] = a[0] * c - a[2] * s; to[1] = a[1] * (1 - 0.75 * Math.min(1, Math.abs(q) / 0.8)); to[2] = a[2] * c + a[0] * s; return to; }
  // Crest and face ahead as seen from d metres off, looking along (ux, uz) at him: how much of the picture they take, as the tangent of the angle. lo and hi: from where to where, he being at 0.
  span(s, ux, uz, d) { const q = s.peak, c = (ux * q.z - uz * q.x) / Math.max(1, d + ux * q.x + uz * q.z), z = FRAME.ahead * s.dir, w = ux * z / Math.max(1, d + uz * z); this.lo = Math.min(0, c, w); this.hi = Math.max(0, c, w); return this.hi - this.lo; }
  // From the side, when the lip falls between them: straight to the place out in front, if he is seen from there. Any smaller turn is shut a moment later, and that made four cuts of one.
  ahead(head, dir, t, com) { const x = head[0] + 5.5, z = head[2] + 3.5 * dir, y = Math.max(this.top(x, z, t) + 1.2, head[1] + 0.6); if (!this.clear(x, y, z, t) || !this.sees(x, y, z, com, t)) return false; this.outside = 1; return true; }
  cut() { this.fresh = true; }
  // s: { peak: { x, y, z }, the crest beside and ahead of him, metres from his board, or null, lip: metres from the breaking part to the rider, not a number while nothing breaks, lipX: metres its crest lies farther in than he, tall: height of the wave there, at: where he is drawn, if not where the pose says, card: 1 while a card covers the lower half, tube: 0..1 inside it, pose, crest: speed of the wave under the rider along +x (0 on open water), dir: 1 or -1, over: true after a fall, lean, speed }
  // He falls, and foam lies in the way to the next view: it would cut to it at once, and a moment later comes the cut to the view from far in front, with nothing but foam between the two. So where it would leap in that first moment, the eye goes on with him from where it was. Only water at the lens ends that sooner.
  linger(c, dt, t, s, aspect) { const L = this.L ||= { s: 0, has: false, held: false, r: [0, 0, 0], k: [0, 0, 0], fov: 0, cam: { eye: [0, 0, 0], target: [0, 0, 0], fov: 50, roll: 0 } }, m = s.at || s.pose.rider.com, e = c.eye; L.s = s.over ? L.s + dt : 0; if (!s.over) L.held = false;
    if (s.over && L.has && L.s < LINGER && s.crest > 0 && (L.held || this.J.T >= 9 /* a cut, not the glide */ && Math.hypot(e[0] - m[0] - L.r[0], e[1] - m[1] - L.r[1], e[2] - m[2] - L.r[2]) > LEAP)) { const h = L.cam; for (let i = 0; i < 3; i++) { h.eye[i] = m[i] + L.r[i]; h.target[i] = m[i] + L.k[i]; } h.fov = L.fov; const [x, y, z] = h.eye; if (this.field.water(x, y, z, t, this.W).air !== false && this.field.water(x, y - 0.3, z, t, this.W).air !== false) { L.held = true; return h; } /* what turned the look away from pads and plots is in L.k already */ L.s = 9; }
    L.held = false; L.has = !this.fresh; for (let i = 0; i < 3; i++) { L.r[i] = e[i] - m[i]; L.k[i] = c.target[i] - m[i]; } L.fov = c.fov; return c; }
  update(dt, t, s, aspect) {
    if (this.fresh) this.airborne?.reset();
    const c = this.linger(this.look_(dt, t, s, aspect), dt, t, s, aspect);
    if (!s.flight && !this.airborne) return c;
    if (this.name !== 'wide' && this.name !== 'front' || !s.flight && !s.over) {
      this.airborne?.reset();
      return c;
    }
    return (this.airborne ??= new FlightLens()).frame(c, s, dt, aspect);
  }
  // In a closing tube the low lip can run across the camera's arc. Look
  // ahead along the moving shot and keep to the air on the rider's side.
  inPocket = false;
  pocketX = 0;
  pocketY = 0;
  pocketBlend = 0;
  pocketZ = 0;
  pocketHold = 0;
  pocket(c, dt, t, s, aspect, fresh) {
    const e = c.eye, m = s.pose.rider.com, F = this.field, v = this.pv;
    const x = e[0], y = e[1], lead = 0.14;
    const under = this.roof(m[0], m[1], m[2], t) < 1e3;
    const u = 0.12, p = this.then;
    for (let j = 0; j < 3; j++) p[j] = m[j] + v[j] * u;
    const entering = !under && this.roof(p[0], p[1], p[2], t + u) < 1e3;
    // Start farther along the open end of the tube, where the leading
    // edge still has room beneath it. Come back along it more slowly.
    const look = 0.22;
    const coming = !under && this.roof(m[0] + v[0] * look, m[1] + v[1] * look, m[2] + v[2] * look, t + look) < 1e3;
    const out = coming ? clamp(INSIDE.off[1] - Math.abs(e[2] - m[2]), 0, 2) : 0;
    if (fresh) this.pocketZ = out;
    this.pocketZ += clamp((out - this.pocketZ) * ease(dt, coming ? 0.1 : 0.3), -10 * dt, 10 * dt);
    const z = e[2] + s.dir * this.pocketZ;
    let aim = 0;
    if (under) {
      // Along a section the wall is seaward and the lip is shoreward.
      // Prefer the nearest slot with headroom now and in the next
      // fraction of a second. When none stays open, keep the shot.
      let best = 0;
      for (let i = 0; i <= 6; i++) {
        const dx = -0.5 * i;
        const A = F.sheets(x + dx, z, t);
        const B = F.sheets(x + dx + v[0] * lead, z + v[2] * lead, t + lead);
        // A wide gap high on the wall would lift the eye behind the crest.
        if (A.length < 3 || B.length < 3 || A[A.length - 1].y > m[1]) continue;
        const gap = Math.min(A[A.length - 2].y - A[A.length - 1].y, B[B.length - 2].y - B[B.length - 1].y);
        const score = Math.min(gap, 1.8) - Math.abs(dx) * 0.22;
        if (score > best) { best = score; aim = dx; }
        if (score >= 1.8) break;
      }
    } else if (coming || entering || fresh) {
      // Before the roof reaches him, look past its edge from the open side.
      const X = x + v[0] * u, Y = y + v[1] * u, Z = z + v[2] * u;
      const ahead = !entering && !this.sees(X, Y, Z, p, t + u, this.half);
      if (ahead || !this.sees(x, y, z, m, t, this.half)) {
        for (let i = 1; i <= 3; i++) {
          if (this.clear(x + i, y, z, t) && (ahead ? this.sees(X + i, Y, Z, p, t + u) : this.sees(x + i, y, z, m, t))) { aim = i; break; }
        }
      }
    }
    const clearance = 0.34;
    // When the leading edge lands, there can still be a slit of air at
    // either end of a frame with water across the path between them.
    // From open water, ease shoreward before that edge reaches the eye.
    // Keep the lead briefly so clearing it does not undo the move at once.
    if (fresh || under) this.pocketHold = 0;
    else {
      this.pocketHold = Math.max(0, this.pocketHold - dt);
      const X = x + this.pocketX;
      if (F.sheets(X, z, t).length < 3) {
        for (let j = 1; j <= 3 && this.pocketHold < u / 2; j++) {
          const h = u * j / 3;
          // Test the return as well. The displaced eye can be clear only
          // because it has moved aside, with the edge still in its way back.
          const back = clamp((aim - this.pocketX) * ease(h, 0.10), -10 * h, 0);
          const A = F.sheets(X + back + v[0] * h, z + v[2] * h, t + h);
          if (A.length > 2 && A[A.length - 2].y - A[A.length - 1].y < 2 * clearance) {
            this.pocketHold = u;
            break;
          }
        }
        if (this.pocketHold > 0) aim = Math.max(aim, 1.5); // m, with the usual 10 m/s limit
      }
    }
    if (fresh) { this.pocketX = aim; this.pocketY = y - m[1]; }
    this.pocketX += clamp((aim - this.pocketX) * ease(dt, 0.10), -10 * dt, 10 * dt);
    // Give height back gradually too, even when the last horizontal
    // offset goes through zero while the two shots differ in height.
    const weight = entering ? 1 : Math.min(1, Math.hypot(this.pocketX, this.pocketZ) / 0.3);
    this.pocketBlend = fresh ? weight : Math.max(weight, this.pocketBlend * Math.exp(-dt / 0.12));
    if (this.pocketBlend < 0.01) { this.pocketY = y - m[1]; return; }
    const moved = x + this.pocketX, L = F.sheets(moved, z, t);
    const floor = Math.max(L[L.length - 1].y, F.bottom(moved, z));
    const roof = L.length > 2 ? L[L.length - 2].y : Infinity;
    if (!(roof > floor)) return;
    const room = Math.min(clearance, (roof - floor) / 2);
    // Duck before the edge reaches the eye. Keep the water and the real
    // pose in frame even when the last opening to him has closed.
    const duck = entering || under && L.length < 3;
    const wish = duck ? floor + room : clamp(under ? Math.min(y, m[1] + INSIDE.up) : y, floor + room, roof - room);
    this.pocketY += clamp((wish - m[1] - this.pocketY) * ease(dt, 0.10), -9 * dt, 9 * dt);
    const height = clamp(mix(y, m[1] + this.pocketY, this.pocketBlend), floor + room, roof - room);
    // Sheets can intersect when the lip lands. A gap in the sorted
    // heights alone does not prove the point is in air.
    if (!F.water(moved, height, z, t, this.W).air) return;
    e[0] = moved; e[1] = height; e[2] = z;
    this.shots.hold(c, m, aspect, 0.74, 0.88);
  }
  // The inside view can survey its options over several frames. Finish
  // that search now if carrying the shoulder eye forward would submerge it.
  canWait(dt, t, s) {
    if (this.shown !== 'shot shoulder' || s.foil || s.made) return true;
    const e = this.cam.eye, v = this.pv;
    return this.field.water(e[0] + dt * v[0], e[1] + dt * v[1], e[2] + dt * v[2], t, this.W).air;
  }
  look_(dt, t, s, aspect) {
    this.half = this.half ? 0 : 1; const from = this.shown, cut = this.fresh; this.cam.placed = false; const shot = this.frame(dt, t, s, aspect);
    const pocket = this.name === 'shoulder' && this.shown === 'inside' && !s.over && !s.made && !s.foil;
    if (pocket) this.pocket(shot, dt, t, s, aspect, cut || !this.inPocket);
    this.inPocket = pocket;
    const c = this.join(shot, dt, t, cut, this.shown !== from);
    // The eye has to dodge the lip even if the bearing search reverses midway
    // through the blend. Ease only the sideways aim, in horizontal half-angles.
    // A hard cut (including a change from behind to in front) has no pan to inherit.
    const join = this.J;
    if (cut || from !== this.shown) join.pan = undefined;
    const panning = this.shown === 'inside' && (join.cam === c || join.pan !== undefined);
    if (panning) {
      const m = s.pose.rider.com, e = c.eye, target = c.target;
      const x = target[0] - e[0], z = target[2] - e[2], k = Math.tan(c.fov * Math.PI / 360);
      const angle = wrap(Math.atan2(z, x) - Math.atan2(m[2] - e[2], m[0] - e[0]));
      const half = Math.atan(k * aspect), side = angle / half;
      if (join.pan === undefined) join.pan = side;
      else {
        const step = 0.5 * dt; // half a horizontal half-angle per second
        join.pan += clamp((side - join.pan) * ease(dt, 0.12), -step, step);
        const yaw = join.pan * half - angle, cs = Math.cos(yaw), sn = Math.sin(yaw);
        target[0] = e[0] + cs * x - sn * z;
        target[2] = e[2] + sn * x + cs * z;
        join.at[4] += yaw / k; // start the next transition from this aim
      }
    }
    if (panning || this.shown === 'rest' || this.J.cam === c && (s.over || this.shown.startsWith('shot '))) {
      const m = s.at || s.pose.rider.com, wide = 0.74;
      this.shots.hold(c, m, aspect, wide, 0.88);
      // On the way out after a fall, turning and tilting together can put him beyond the side even when each angle fits on its own. Keep his height in the picture.
      if (this.shown === 'rest' && this.J.cam === c) {
        const e = c.eye, d = m.map((v, i) => v - e[i]), look = c.target.map((v, i) => v - e[i]), n = seenAt(d, look, c.fov, aspect, c.roll);
        if (n && Math.abs(n[0]) > wide) {
          const l = Math.hypot(...look);
          aimAt(d, clamp(n[0], -wide, wide), n[1], c.fov, aspect, c.roll, look);
          for (let i = 0; i < 3; i++) c.target[i] = e[i] + look[i] * l;
        }
      }
    }
    return this.offPads(this.clearOf(c, dt, t, s, aspect), dt, s, aspect);
  }
  // While he rides he stands neither beside nor under the thumb pads, however large they are: the look turns softly, just so far that he is clear of them. s.pads: see padsOf()
  offPads(c, dt, s, aspect) {
    const O = this.off_ ||= { by: [0, 0], go: [0, 0], plots: false, was: null, eye: [0, 0, 0], target: [0, 0, 0], g: [0, 0, 0] }, none = s.over || s.card || this.shown === 'tow', P = none ? null : s.pads, B = none || this.shown === 'eyes' ? null : s.plots, e = c.eye, T = c.target, by = O.by; if (B) O.plots = true; const back = O.plots && s.over && Math.abs(by[0]) + Math.abs(by[1]) >= 1e-3; /* he falls: the look goes back from there softly too */ if (!back && (!P && !B && Math.abs(by[0]) + Math.abs(by[1]) < 1e-3 || s.over) || !s.pose.rider) { O.plots = false; by[0] = by[1] = O.go[0] = O.go[1] = 0; O.was = this.shown === 'tow' ? [...e] /* when he lets go he glides clear of the pads, no hop */ : null; return c; }
    const m = back && s.at || s.pose.rider.com, look = O.g, d = [m[0] - e[0], m[1] - e[1], m[2] - e[2]]; for (let i = 0; i < 3; i++) look[i] = T[i] - e[i]; const n = seenAt(d, look, c.fov, aspect, c.roll || 0), to = [0, 0], cut = !O.was || Math.hypot(e[0] - O.was[0], e[1] - O.was[1], e[2] - O.was[2]) > 2.5; O.was = [...e]; if (!n) return c;
    if (P) { const u = 1 / Math.hypot(...d) / Math.tan(c.fov * Math.PI / 360) /* one metre at him */, feet = n[1] - 1.05 * u, a = OFF.half * u / aspect, l = P.l + a, r = P.r - a, h = clamp((feet - P.top) / 0.25, 0, 1), low = 1 - h * h * (3 - 2 * h);
      if (P.r - P.l > OFF.gap && r > l) to[0] = low * (clamp(n[0], l, r) - n[0]); else to[1] = clamp(P.top + 0.03 - feet, 0, Math.max(0, OFF.high - n[1] - 0.8 * u)); }
    // The plots of the live view beside him: he keeps to what they and the pads leave free. The push grows toward their edge, sideways and from above and below: no switch
    if (B) { const u = 1 / Math.hypot(...d) / Math.tan(c.fov * Math.PI / 360), a = 1.3 * u / aspect /* he and his board */, x = n[0] + to[0], y = n[1] + to[1], ease = q => { const h = clamp(q, 0, 1); return h * h * (3 - 2 * h); }, by_ = ease(1 + (B.top - (y - 1.05 * u)) / 0.3) * ease(1 + (y + 0.95 * u - B.low) / 0.3), mid = B.side < 0 ? ((B.edge + (P ? P.r : 1)) / 2) : (B.edge + (P ? P.l : -1)) / 2, z = -B.side * (B.edge - x) + a, k = OFF.soft, push = z < -k ? 0 : z > k ? z : (z + k) * (z + k) / (4 * k); /* no farther than the middle of what is free */ to[0] += -B.side * Math.min(push, Math.max(0, -B.side * (mid - x))) * by_; }
    for (let i = 0; i < 2; i++) { const w = 2 / OFF.secs, x = by[i] - to[i], q = O.go[i] + w * x, k = Math.exp(-w * dt); if (cut) { by[i] = to[i]; O.go[i] = 0; } else if (dt > 0) { by[i] = to[i] + (x + q * dt) * k; O.go[i] = (O.go[i] - w * q * dt) * k; } } if (Math.abs(by[0]) + Math.abs(by[1]) < 1e-3) return c;
    const f = Math.hypot(...look) || 1; aimAt(d, n[0] + by[0], n[1] + by[1], c.fov, aspect, c.roll || 0, O.g); for (let i = 0; i < 3; i++) { O.eye[i] = e[i]; O.target[i] = e[i] + O.g[i] * f; } O.fov = c.fov; O.roll = c.roll; O.near = c.near; O.dry = c.dry; return O;
  }
  // While the card before the start lies over the picture he stands in the middle of what it leaves free, whole, and the lens gives way if that is too small for him. When the card has gone the look goes back softly. free: [left, top, right, bottom], 0 to 1
  clearOf(c, dt, t, s, aspect) {
    const G = this.free ||= { k: 0, on: false, eye: [0, 0, 0], target: [0, 0, 0], fov: 60, roll: 0, near: 0.12, g: [0, 0, 0] }, R = s.card ? s.free : null; if (s.over || !R && !(G.k > 0)) { G.k = 0; return c; } if (R) { G.R = [...R]; G.k = 1; } else G.k = Math.max(0, G.k - dt / G.T);
    const [l, u, r, b] = G.R, m = s.pose.rider.com, up = s.big ? BODY.wing : BODY.up, low = s.foil ? BODY.foil : BODY.low, wide = s.big ? 4.4 : 2.3, e = c.eye, T = c.target, E = G.eye, d = G.g, w = G.k * G.k * (3 - 2 * G.k), y = m[1] + (up - low) / 2, need = Math.max((up + low) / (b - u), wide / aspect / (r - l)) / 1.84, was = Math.tan(c.fov * Math.PI / 360), n = Math.hypot(T[0] - e[0], T[1] - e[1], T[2] - e[2]) || 1;
    const near = Math.hypot(m[0] - e[0], y - e[1], m[2] - e[2]) || 1, most = Math.max(was, 0.6), k = 1 + (clamp(need / near / most, 1, 5) - 1) * w; /* where the lens would have to be too wide for that, the eye goes farther off, or he would be bent */ if (R) G.T = Math.min(2.2, 0.7 + near * (k - 1) / 15); /* s for the way back: the farther, the longer */ for (const i of [0, 2]) E[i] = m[i] + (e[i] - m[i]) * k; E[1] = k > 1 ? Math.max(y + (e[1] - y) * Math.min(k, 1.5), Math.max(this.top(E[0], E[2], t), this.field.bottom(E[0], E[2])) + 1) : e[1];
    d[0] = m[0] - E[0]; d[1] = y - E[1]; d[2] = m[2] - E[2]; const far = Math.hypot(d[0], d[1], d[2]) || 1, vh = Math.min(most * 1.1, Math.max(was, need / far)), fov = Math.atan(vh) * 360 / Math.PI; aimAt(d, l + r - 1, 1 - u - b, fov, aspect, 0, G.g); for (let i = 0; i < 3; i++) G.target[i] = E[i] + ((T[i] - e[i]) / n * (1 - w) + G.g[i] * w) * far; G.fov = c.fov + (fov - c.fov) * w; G.roll = c.roll * (1 - w); G.near = c.near; G.dry = c.dry; return G;
  }
  // From one view into another in the same ride, as when he falls or the water closes over him: no leap. The eye goes round him on an arc, and its way out from him, its height, his size in the picture and his place in it go over together. Half round him or more it cuts: the way there would lead through the wave.
  // The height on the way: over the water, but where a lip hangs over the eye, over the water under it. The lip is no ground to be lifted onto
  // On the way in under the lip: it sees the lip coming and is down before it is there, and comes up softly after it; k: how much of this is left, 0 at the end of the way, where the view itself sees to it
  under(x, y, z, dt, t, k) { const J = this.J, F = this.field, vx = J.x === undefined ? 0 : (x - J.x) / dt, vz = J.x === undefined ? 0 : (z - J.z) / dt, far = Math.hypot(vx, vz) > 60 ? 0 : 1; { const L = F.sheets(x, z, t); if (L.length) y = Math.max(y, L[L.length - 1].y + 0.5 + 0.7 * k, this.field.bottom(x, z) + 0.5); } let to = y; for (let u = 0.05; u < 0.7; u += 0.05) { const L = F.sheets(x + vx * u * far, z + vz * u * far, t + u), n = L.length; if (n > 2) to = Math.min(to, y - Math.max(0, y - Math.max(L[n - 2].y - 0.5, L[n - 1].y + 0.4)) * Math.min(1, (0.7 + 0.1 - u) / 0.7)); /* the nearer it is, the lower */ } if (J.x === undefined) J.v = 0; const W = 2 / 0.18, d = J.h - to, q = J.v + W * d, e = Math.exp(-W * dt); J.v = (J.v - W * q * dt) * e; J.x = x; J.z = z; const soft = (to + (d + q * dt) * e) * k + y * (1 - k), L = F.sheets(x, z, t), n = L.length; return Math.max(n > 2 && soft > L[n - 2].y - 0.1 && soft < L[0].y + 0.2 ? Math.min(soft, L[n - 2].y - 0.1) : soft, n ? L[n - 1].y + 0.3 : -1e9); }
  between(x, y, z, t) { this.shut = false; if (this.J?.low) { const L = this.field.sheets(x, z, t); if (L.length > 2) { const h = Math.max(y, Math.max(L[L.length - 1].y, this.field.bottom(x, z)) + 0.6); const lip = L[L.length - 2].y; if (h < lip - 0.2) return h; if (lip > L[L.length - 1].y + 0.6) return Math.min(h, lip - 0.12); /* the edge of the lip just comes over it: it ducks, or it would be up on the lip for one picture and under it again */ this.shut = true; /* the lip has come down on it */ if (this.shown === 'inside' && L[0].y < this.J.h + 0.4) return Math.max(y, L[0].y + 0.2, this.J.h - 22 * this.J.dt); /* the thin edge passes just under it: it stays there, or it would leap onto the lip for one picture and under it again */ } else { const a = this.a, w = this.field.water(a[0], a[1], a[2], t, this.W); this.shut = !w.air && w.depth > 0.5 || this.field.sheets(a[0], a[2], t).length > 2; } /* on top of it, with him under it: from there nothing is to be seen */ } /* into the tube or out of it: under the lip all the way, no hop onto it */
    const surface = this.top(x, z, t), top = Math.max(surface, this.field.bottom(x, z)) + 1.2;
    if (y >= top) return y;
    const L = this.field.sheets(x, z, t);
    if (L.length > 2) {
      const h = Math.max(y, Math.max(L[L.length - 1].y, this.field.bottom(x, z)) + 1);
      // Keep the extra room over the lip on the way out after a fall. Under it the eye still has to fit between two sheets.
      if (this.clear(x, h, z, t, 0.35)) return this.shown === 'rest' && !this.J?.low && h >= surface ? Math.max(h, surface + CLEAR) : h;
    }
    return top;
  }
  // Behind the ski, for the views from in front: from the shoulder of the ski back to him, so that he stands large and alone on his rope, with the swell behind him and nobody before him. When he lets go the eye glides to the view that was chosen
  towed(dt, t, s, aspect, fresh) {
    const K = TOW, c = this.cam, e = c.eye, T = c.target, a = this.a, k = s.ski, G = this.tw ||= { n: 1, y: 0 }, X = k.x - a[0], Z = k.z - a[2], r = Math.hypot(X, Z); if (!(r > 3 && r < 40)) return null; const side = (Math.sin(k.h) * X - Math.cos(k.h) * Z) / r, h = Math.cos(k.h) * X + Math.sin(k.h) * Z > 0 ? LINE * (1 - clamp(side * (fresh ? 0 : G.n) / 0.4, 0, 0.8)) : 0 /* out on the side of the eye the two would stand too far apart for one picture: there it goes round with him */, U = X / r * (1 - h) + Math.cos(k.h) * h, W_ = Z / r * (1 - h) + Math.sin(k.h) * h, l_ = Math.hypot(U, W_), u = U / l_, w = W_ / l_; /* mostly along the way of the ski, and not along the rope: or the eye went round with him, and his way out to the side was not to be seen */ if (fresh) G.n = s.dir * u > 0 ? 1 : -1; /* on the side to which the eye goes when he lets go: so it never crosses the way of the ski */
    const z = k.z + w * K.on + u * K.side * G.n, x0 = k.x + u * K.on - w * K.side * G.n, x1 = x0 - a[0] - K.shore * Math.max(0, (z - a[2]) * s.dir), x = x0 + (Math.sqrt(x1 * x1 + 4) - x1) / 2 /* never seaward of him: behind him is the wave, not the beach */; let wet = this.field.bottom(x, z); for (const v of [0, 0.4, 0.8]) wet = Math.max(wet, this.top(x + this.pv[0] * v, z + this.pv[2] * v, t + v)); const hides = Math.abs(Math.atan2((k.x - x) * (a[2] - z) - (k.z - z) * (a[0] - x), (k.x - x) * (a[0] - x) + (k.z - z) * (a[2] - z))), y = Math.max(k.y + K.up + 1.9 * clamp((4.6 - Math.hypot(x - k.x, z - k.z)) / 2.4, 0, 1) /* close over the ski: high enough that the driver is not in the picture */ + RISE.up * clamp((RISE.from - hides) / (RISE.from - RISE.to), 0, 1), wet + 0.9); G.y = fresh ? y : Math.max(G.y + (y - G.y) * (1 - Math.exp(-dt / RISE.secs)), this.top(x, z, t) + 0.6);
    e[0] = x; e[1] = G.y; e[2] = z; const d = Math.max(4, r + K.on), vh = Math.tan(K.lens * Math.PI / 360), qh = Math.atan2(a[2] - z, a[0] - x), yaw = qh + Math.atan(K.put * vh * aspect), pitch = Math.atan2(a[1] - G.y, d) - Math.atan(K.high * vh); T[0] = x + Math.cos(yaw) * d; T[1] = G.y + Math.tan(pitch) * d; T[2] = z + Math.sin(yaw) * d; c.fov = K.lens; c.roll = 0; c.near = 0.12; return c;
  }
  // Is any of the ski still in the last picture, and not in the eye's face?
  holds(k, c, aspect) { const e = c.eye, F = [c.target[0] - e[0], c.target[2] - e[2]], n = Math.hypot(F[0], F[1]) || 1, X = k.x - e[0], Z = k.z - e[2], z = (F[0] * X + F[1] * Z) / n, x = (F[0] * Z - F[1] * X) / n; return Math.hypot(X, Z) > 2.2 && z > 0 && Math.abs(x) < z * Math.tan(c.fov * Math.PI / 360) * aspect + 2; }
  // Water has come between on the way, and from where it is going he is seen: then it is there at once. A second and a half behind the lip is worse than a cut
  barred(at, c, t) { const a = this.a, D = Math.exp(at[1]), x = a[0] + Math.cos(at[0]) * D, z = a[2] + Math.sin(at[0]) * D, y = this.between(x, a[1] + at[2] + (this.J?.lift || 0), z, t); return !this.sees(x, y, z, a, t) && this.sees(c.eye[0], c.eye[1], c.eye[2], a, t); }
  join(c, dt, t, cut, other) {
    const J = this.J ||= { at: [0, 0, 0, 0, 0, 0], off: [0, 0, 0, 0, 0, 0], T: 9, on: false, h: 0, dt: 0, cam: { eye: [0, 0, 0], target: [0, 0, 0], fov: 60, roll: 0, near: 0.12, dry: true } }, { at, off } = J, a = this.a, e = c.eye, g = c.target, X = e[0] - a[0], Y = e[1] - a[1], Z = e[2] - a[2], d = Math.max(0.5, Math.hypot(X, Z)), full = Math.hypot(d, Y), k = Math.tan(c.fov * Math.PI / 360), yaw = Math.atan2(-Z, -X), fx = g[0] - e[0], fz = g[2] - e[2];
    const now = [Math.atan2(Z, X), Math.log(d), Y, Math.log(full * k), wrap(Math.atan2(fz, fx) - yaw) / k, (Math.atan2(g[1] - e[1], Math.hypot(fx, fz)) - Math.atan2(-Y, d)) / k];
    if (cut) J.T = 9; else if (other && J.on) { for (let i = 0; i < 6; i++) off[i] = at[i] - now[i]; off[0] = wrap(off[0]); J.T = Math.abs(off[0]) > 2.4 || (J.from === 'shot shoulder' && this.shown === 'inside' || J.from === 'inside' && this.shown === 'shot shoulder') /* from behind him to before him, and back: the way there leads through him or the lip */ || this.shown === 'tow' /* the ride begins with it */ || this.shown === 'inside' && Math.hypot(Math.exp(at[1]) * Math.cos(at[0]) - X, at[2] - Y, Math.exp(at[1]) * Math.sin(at[0]) - Z) > NEARBY ? 9 : 0; J.low = this.shown === 'inside' || J.from === 'inside'; J.long = this.shown === 'rest' ? clamp(1.9 * Math.exp(now[1] + 0.6 * Math.max(0, off[1])) * Math.hypot(off[0], off[1]) / (JOIN * SWIFT), 1, 2) : J.from === 'tow' ? 1.6 /* he has just let go: no hurry */ : J.from === 'inside' ? clamp(1.9 * Math.hypot(Math.exp(at[1]) * Math.cos(at[0]) - X, at[2] - Y, Math.exp(at[1]) * Math.sin(at[0]) - Z) / (JOIN * 14), 1, 2.5) /* out of the tube it draws back slowly: he comes out, and the wave opens round him */ : 1; J.roll = J.was - c.roll; J.hid = 0; J.lift = J.climb = 0; }
    J.on = true; J.from = this.shown; { let near = 0; if (this.shown === 'inside' && J.T < 1.5 && !cut) { this.shots.now = t; const q = Math.atan2(Math.cos(at[0]), Math.sin(at[0]) * this.dir), d = Math.min(12, Math.exp(at[1])); for (const u of [0.2, 0.4, 0.6, 0.8]) near = Math.max(near, 1 - this.shots.open(q, d, t + u, this.dir)); } J.rush = cut || !(J.T < 9) ? 0 : (J.rush || 0) + (near - (J.rush || 0)) * (1 - Math.exp(-dt / 0.12)); } /* the lip will come between them on the way in: it goes sooner, to be past before that */ J.T += (this.shots.till > t ? (this.shown === 'inside' ? 1.35 : 2.5) : 1) * (1 + 1 * J.rush) * dt; /* in under the lip before it is down */ const u = Math.min(1, J.T / JOIN / (J.long || 1)), w = 1 - u * u * u * (10 - 15 * u + 6 * u * u); J.lift = this.shown === 'rest' && w > 0 ? (J.lift || 0) * Math.min(1, w / (J.w || w)) + Math.max(0, J.climb || 0) * dt : 0; J.w = w; for (let i = 0; i < 6; i++) at[i] = now[i] + (w > 0 ? off[i] * (i === 2 && this.shown === 'inside' ? Math.pow(w, 2) /* first down, then round and in under the lip */ : w) : 0); J.was = c.roll; if (!(w > 0)) { J.h = e[1]; J.x = undefined; return c; }
    const o = J.cam; J.dt = dt; { const up = this.shown === 'rest' && J.lift < 12 && this.barred(at, c, t) ? 16 : 0; J.climb = (J.climb || 0) + (up - (J.climb || 0)) * (1 - Math.exp(-dt / 0.1)); } /* a swell comes between them on the long way after a fall: the eye rises over it, m/s; before, it waited and then sprang */ J.hid = !(this.shown === 'inside' && u > 0.5) && (this.barred(at, c, t) || this.shut && this.shown === 'rest') ? this.shut && this.shown === 'rest' ? 9 : (J.hid || 0) + dt : 0; if (J.hid > (J.long > 1 || this.shown === 'inside' || this.shown === 'rest' ? 0.45 : 0)) { /* on the long way after a fall a swell may hide him for a moment: better than a leap */ J.T = 9; J.h = e[1]; J.x = undefined; for (let i = 0; i < 6; i++) at[i] = now[i]; return c; } const D = Math.exp(at[1]), x = a[0] + Math.cos(at[0]) * D, z = a[2] + Math.sin(at[0]) * D, y0 = a[1] + at[2] + J.lift, y1 = this.between(x, y0, z, t), y2 = this.shown === 'inside' && w < 0.25 ? y0 + (y1 - y0) * 4 * w : y1, y = this.shown === 'inside' && J.low && dt > 0 && J.T < 9 ? this.under(x, y0, z, dt, t, Math.min(1, 4 * w)) : y2 /* near its end the way goes over into the height of the view itself, or it would drop there */, n = Math.hypot(D, a[1] - y), K = Math.exp(at[3]) / n, q = Math.atan2(a[2] - z, a[0] - x) + at[4] * K, v = Math.atan2(a[1] - y, D) + at[5] * K;
    o.eye[0] = x; o.eye[1] = J.h = y; o.eye[2] = z; o.target[0] = x + Math.cos(q) * n; o.target[1] = y + Math.tan(v) * n; o.target[2] = z + Math.sin(q) * n; o.fov = Math.atan(K) * 360 / Math.PI; o.roll = J.was = c.roll + (J.roll || 0) * w; o.near = c.near; o.dry = c.dry; o.placed = c.placed; return o;
  }
  frame(dt, t, s, aspect) {
    if (this.fresh || s.over) this.shots.within = false; this.dir = s.dir; this.tubed = s.tube > 0.3 || this.shown === 'inside' || this.shots.till > t; const c = this.cam, com = s.at || s.pose.rider.com, a = this.a, v = this.v, L = this.last, pv = this.pv, tall = clamp((1.15 - aspect) / 0.65, 0, 1), h = Math.max(dt, 1e-4);
    if (this.fresh) { for (let i = 0; i < 3; i++) { a[i] = L[i] = com[i]; pv[i] = v[i] = s.vel ? s.vel[i] : 0; } this.k = 1; this.lift = 0; this.away = 0; this.bank = 0; this.swing = this.goal = 0; this.dist = 0; this.side = s.dir; this.big = this.near = 0; this.pace = 1; this.gone = 8; this.dipNo = this.turnNo = this.nigh = this.over = this.blind = this.outside = 0; this.zoom = 1; }
    // Where the rider is and goes. Sideways it follows closely; up and down it lets chop pass and follows a drop.
    for (let i = 0; i < 3; i++) { const now = clamp((com[i] - L[i]) / h, -40, 40); if (dt > 0) pv[i] += (now - pv[i]) * ease(dt, i === 1 ? 0.22 : 0.1); L[i] = com[i]; const w = i === 1 ? 7 : 16, d = com[i] - a[i], ex = Math.exp(-w * dt), q = v[i] - pv[i]; // critically damped, with the rider's own speed fed in, so there is no lag at a steady pace
      const j = pv[i] * dt - d, B = q + w * j; a[i] = com[i] + (j + B * dt) * ex; v[i] = pv[i] + (q - w * B * dt) * ex; }
    const close = this.name === 'close' && s.crest > 0, bare = (close || this.name === 'shoulder' || this.name === 'front' && s.made && aspect < 0.85 /* upright the foil's own stands so far round that neither lip nor plough is in it */) && !s.pose.wing; /* no sail to look past: the same view as on a surfboard */ if (s.foil && (FOILED[this.name] || close) && !bare) { const as = 'foil-' + this.name, c3 = this.foiled.look(this.name, dt, t, s, aspect, this.fresh || this.shown !== as); if (c3) { this.shown = as; this.fresh = false; this.was = false; return c3; } }
    if (!s.foil && SHOTS[this.name] && s.towing && s.ski?.on > 0 && !s.ski.out && (aspect < 0.85 || this.name === 'front' || this.name === 'close' /* there the ski stood in front of him, or out of the picture */) && !s.over) { const c0 = this.towed(dt, t, s, aspect, this.fresh || this.shown !== 'tow'); if (c0) { this.shown = 'tow'; this.fresh = false; this.was = false; return c0; } }
    if (!s.foil && SHOTS[this.name] || bare) { const c2 = this.shots.look(this.name, dt, t, s, aspect, this.fresh || this.shown !== 'shot ' + this.name); if (c2) { this.shown = 'shot ' + this.name; /* not the name alone: wide is in both files, and views.js would go on from where its eye was in some earlier ride */ this.fresh = false; this.was = false; return c2; } if (this.shots.within && !s.over && s.crest > 0) { if (!this.fresh && this.shown !== 'inside' && this.shots.waits(dt, t, s, aspect) && this.canWait(dt, t, s)) { for (let i = 0; i < 3; i++) { this.cam.eye[i] += this.pv[i] * dt; this.cam.target[i] += this.pv[i] * dt; } return this.cam; } /* on its way in: so long it goes along with him */ const c5 = this.shots.inside(dt, t, s, aspect, this.fresh || this.shown !== 'inside'); this.shown = 'inside'; this.fresh = false; this.was = false; return c5; } } if ((MORE[this.name] || this.name === 'wide' && s.crest > 0) && !homeward(s, this.field)) { const c2 = this.views.look(this.name, dt, t, s, aspect, this.fresh || this.shown !== this.name); if (c2) { this.shown = this.name; this.fresh = false; this.was = false; return c2; } } if (s.over && s.crest > 0) { const c4 = (this.rested ||= new Rest(this)).look(dt, t, s, aspect, this.fresh || this.shown !== 'rest'); this.shown = 'rest'; this.fresh = false; this.was = false; return c4; } if (this.shown !== 'near') { this.shown = 'near'; if (!this.fresh) { this.fresh = true; this.k = 1; this.lift = this.away = this.bank = this.swing = this.goal = this.dist = this.big = this.near = 0; this.side = s.dir; this.pace = 1; this.gone = 8; } }
    // Direction of view: along the wave with a turn toward where the rider really goes; on open water, along the course.
    const rx = pv[0] - s.crest, rz = pv[2], rl = Math.hypot(rx, rz) || 1e-6; let yaw; if (s.crest > 0) { this.side += (Math.sign(rz || s.dir) - this.side) * ease(dt, Math.abs(rz) > 2 ? 1.6 : 30); const way = this.side >= 0 ? 1 : -1, g = 0.4 * clamp(rl / 6, 0, 1); const T0 = Math.max(1, s.tall || 0); /* a giant that has broken past him stands over him: up to it, then */ const giant = clamp((T0 - 11) / 3, 0, 1); this.nigh += ((s.lip < 1.5 * T0 && s.lip > -2 * T0 ? clamp((1.5 * T0 - s.lip) / (0.7 * T0), 0, 1) * mix(1, clamp(1.4 + 2 * s.lip / T0, 0, 1), giant) : 0) - this.nigh) * (this.fresh ? 1 : ease(dt, 0.3)); const face = s.peak && this.name !== 'side' ? mix(0.16, mix(FRAME.turn[0], FRAME.turn[1] + 0.25 * clamp((-(s.peak.x) - 26) / 8, 0, 1) /* its crest is still far off */, tall), (1 - clamp(s.tube || 0, 0, 1)) * (1 - this.nigh)) : 0.16; yaw = Math.atan2(0.75 * way + g * rz / rl, -face + g * rx / rl); } else yaw = rl > 0.7 ? Math.atan2(rz, rx) : s.course ?? this.yaw;
    if (this.fresh) this.yaw = yaw; const err = wrap(yaw - this.yaw); this.yaw = wrap(this.yaw + clamp(err * ease(dt, 0.5 / (1 + 2.5 * Math.abs(err))), -2.4 * dt, 2.4 * dt));
    const X = Math.cos(this.yaw), Z = Math.sin(this.yaw), wave = s.crest > 0 ? 1 : 0, over = this.away += ((s.over ? 1 : 0) - this.away) * ease(dt, 0.5), side = this.name !== 'shoulder' && backward(this.name), arm = this.arm, look = this.look, want = this.want;
    // How far off: lower and nearer when he is slow, further back and out on a big wave so that its height shows. When the breaking part comes near, the eye drops back behind it and out in front of it, so that rider and lip are both in the picture; in the tube it goes in with him.
    const H = wave ? clamp(s.tall || 0, 0, 20) : 0, tube = wave && !s.over ? clamp(Math.max(s.tube || 0, this.name === 'shoulder' && this.shots.till > t ? 0.7 : 0), 0, 1) : 0, seen0 = wave && !s.over && s.lip > -0.4 * H - 2 && s.lip < 2.4 * H + 4; if (seen0) this.gone += (clamp(s.lip, 0, 24) - this.gone) * (this.fresh ? 1 : ease(dt, 0.4)); this.near += ((seen0 ? 1 - tube : 0) - this.near) * (this.fresh ? 1 : ease(dt, seen0 && !tube ? 0.9 : 0.35)); this.big += (clamp((H - 3) / 11, 0, 1) - this.big) * (this.fresh ? 1 : ease(dt, 0.8)); const fast = clamp(rl / 7, 0, 1); this.pace += (fast - this.pace) * (this.fresh ? 1 : ease(dt, 0.7)); const big = this.big, near = this.near, slow = 0.72 + 0.28 * this.pace;
    let back = mix(s.big ? 5.8 : 4.6, s.big ? 6.6 : 5.4, tall) * (s.big ? 1 : slow) + (side ? 5 : 3) * big, up = (mix(1.25, 1.7, tall) + (s.big ? 0.25 : 0)) * (s.big ? 1 : slow) + 1.7 * big; back = mix(back, Math.max(back, Math.min(this.gone + 5 + (side ? 2 : 0) * big, 11 + (side ? 4 : -2) * big)), near); up += near * (0.4 + 0.1 * H); if (side) { back = -mix(5.2, 6.4, tall) - 3.5 * big; up = 0.9 + 1.2 * big; } back = mix(back, side ? back : 3.6, tube); up = mix(up, side ? up : 0.7, tube);
    const out = (side ? 2.6 + 2 * big : mix(1.6, 1.1, tall) + 2 * big + near * (1.2 + 0.32 * Math.min(H, 5))) * (1 - 0.7 * tube) * (1 - 0.6 * over); arm[0] = -X * back + (wave ? out : -Z * (side ? 3.5 : 0.5)); arm[1] = up; if (wave) arm[0] += 3 * over; arm[2] = -Z * back + (wave ? 0 : X * (side ? 3.5 : 0.5)); if (over > 0) { const q = mix(1, OVER.off / Math.hypot(arm[0], arm[2]), over); arm[0] *= q; arm[2] *= q; arm[1] = mix(arm[1], OVER.up, over); }
    const F = FAR[this.name]; if (F) { const q = 1 - over, z = 1 - 0.8 * tube; arm[0] = arm[0] * mix(1, F.back, q * z) + wave * F.out * H * q * z; arm[2] *= mix(1, F.back, q * z); arm[1] = arm[1] * mix(1, F.up, q * z) + (F.rise * H + (F.lift || 0)) * q * z; }
    // From the side: lower over the trough. In the tube, after a fall and where water comes between, as before.
    if (side && wave) { const w = (1 - tube) * (1 - over) * clamp(1.6 - 3.2 * big, 0, 1); arm[0] += w * WALL.out * H; if (this.fresh || (this.dipNo = (this.dipNo + 1) % 3) === 0) this.sillTo = this.top(a[0] + arm[0], a[2] + arm[2], t) + WALL.eye; glide(this, 'sill', this.sillTo, dt, 0.4); arm[1] = mix(arm[1], Math.min(arm[1], mix(this.sill - a[1] - 0.55, arm[1], this.over)), w * WALL.low); }
    // Upright: see STAND. On top of the wave the eye stays down in front of it, or he goes over and takes the view of the wall with him.
    const free = s.lip < 0 ? clamp(1 + 1.4 * clamp((H - 2.4) / 0.8, 0, 1) * s.lip / Math.max(1, H), 0, 1) : 1; glide(this, 'stand', free, dt, 0.4); const slim = side && wave ? tall * clamp(this.stand, 0, 1) * (1 - tube) * (1 - over) : 0; if (slim > 0) {
      const on = Number.isFinite(s.lip), q = s.peak, top = q && !(q.x > 0.3 * H) ? clamp(1.6 - q.y / (0.2 * H + 0.1), 0, 1) : 0, l = on ? clamp(s.lip, 0.9 * H + 1, 90) : 45, w = Math.tan(mix(46, 58, tall) * Math.PI / 360) * aspect * this.zoom, most = clamp((H - 5.5) / 3, 0, 1) * (on ? clamp((s.lip / Math.max(1, H) - 1.3) / 1.7, 0, 1) : 0) * (1 - 0.8 * top);
      glide(this, 'far', most, dt, most > this.far ? 1.4 : 0.8); glide(this, 'crown', top, dt, 0.6); const n = on ? s.lip / Math.max(1, H) : 9, way = on ? Math.max(most, clamp(Math.max((3.5 - n) / 1.5, (mix(45, 32, clamp((H - 2) / 2, 0, 1)) - s.lip) / 12), 0, 1) * clamp(1 + n + clamp(-(s.lipX || 0) / Math.max(1, H) - 1.5, 0, 1), 0, 1)) : 0, az = clamp(mix(STAND.out, Math.atan2(-(s.lipX || 0) - 0.45 * H, l) - mix(STAND.right[0], STAND.right[1], clamp((n - 3) / 4, 0, 1)) * Math.atan(w), way) + STAND.crown * this.crown, STAND.turn[0], STAND.turn[1]); glide(this, 'az', az, dt, 0.45 + 0.45 * this.far, 1.3 - 0.9 * this.far);
      const d = mix(mix(STAND.near[0], STAND.near[1], clamp((H - 2) / 4, 0, 1)), STAND.far, this.far), x = Math.sin(this.az) * d, z = s.dir * Math.cos(this.az) * d; let y = mix(arm[1], STAND.up * d, this.far); const wet = this.top(a[0] + x, a[2] + z, t) + 1.4; glide(this, 'floor', wet, dt, wet > this.floor ? 0.2 : 0.7); /* chop goes by under the eye without lifting it */ const low = this.floor - a[1] - 0.55; y = Math.max(mix(y, Math.min(y, low), this.crown), low);
      if (this.fresh || (this.dipNo = (this.dipNo + 1) % 3) === 0) { const c1 = this.try; let more = 0; c1[0] = x; c1[2] = z; for (; more < 7; more++) { c1[1] = y + more * 0.035 * d; if (this.reach(HEAD(this.e, a), c1, t) > 0.95) break; } this.riseTo = more < 7 ? more * 0.035 * d : 0; } glide(this, 'rise', this.riseTo, dt, this.riseTo > this.rise ? 0.3 : 1.6); arm[0] = mix(arm[0], x, slim); arm[1] = mix(arm[1], y + this.rise, slim); arm[2] = mix(arm[2], z, slim); }
    // On a wave the crest above him and the face ahead of him belong in the picture. A narrow one shows them only from further off, so it goes back just as far as it must.
    const fov = mix(side ? 46 : 56, side ? 58 : 66, tall), wide = Math.tan(fov * Math.PI / 360) * aspect, frame = s.peak && wave && !side && !F ? (1 - tube) * (1 - over) * (1 - this.nigh) : 0; // with the breaking part close by, the view from behind and above it is the better one: from below, its water falls between
    if (frame) { const l = Math.hypot(arm[0], arm[2]), ux = -arm[0] / l, uz = -arm[2] / l; let d = l; for (let i = 0; i < 24 && d < mix(FRAME.far, HUGE.far, big) && this.span(s, ux, uz, d) > 2 * FRAME.fill * wide; i++) d += 0.5; this.dist += (d - l - this.dist) * (this.fresh || !this.dist ? 1 : ease(dt, 0.6)); const m = Math.max(0, this.dist) * frame, q = 1 + m / l; arm[0] *= q; arm[2] *= q; if (this.fresh || (this.dipNo = (this.dipNo + 1) % 3) === 0) { const y = this.top(a[0] + arm[0], a[2] + arm[2], t) + FRAME.eye + HUGE.eye * big - a[1] - 0.55; this.dip += (y - this.dip) * (this.fresh ? 1 : ease(3 * dt, 0.25)); } arm[1] = mix(arm[1], Math.min(arm[1], mix(this.dip, arm[1], Math.max(mix(FRAME.rise, HUGE.rise, big), this.over))), frame); }
    // A wing would hide its rider: the eye swings round to the other side of it. The side is worked out slowly, so a wing passing over does not throw the view about.
    const g = s.pose.wing; if (g && (!side || !wave)) { const off = -Z * (g.p[0] - com[0]) + X * (g.p[2] - com[2]), want = -clamp(off / 0.35, -1, 1); if (this.fresh) this.open = want; this.open += (want - this.open) * ease(dt, 0.8); if (side) { const m = 9 * this.open, k = -2.6; arm[0] = X * k - Z * m; arm[2] = Z * k + X * m; } const q = side ? 0 : 0.95 * this.open, c0 = Math.cos(q), s0 = Math.sin(q), A = arm[0], B = arm[2]; arm[0] = A * c0 + B * s0; arm[2] = B * c0 - A * s0; }
    const head = this.e; head[0] = a[0]; head[1] = a[1] + 0.55; head[2] = a[2];
    // Where the water closes in behind the rider (in a tube), the eye swings round toward the open side: lower, and out in front of the wave, then ahead looking back.
    const from = this.from, sign = arm[2] > 0 ? -1 : 1; from[0] = arm[0]; from[1] = arm[1]; from[2] = arm[2];
    // It keeps to the smallest turn that shows him, even from close by; a large turn is a cut, because a slow pan would go through the falling water.
    let none = false; if (wave && !s.over) {
      let best = this.goal, now = this.reach(head, this.turn(best * sign, this.try), t); if (now > 0.95 && best > 0) { const q = Math.max(0, best - 0.35); if (this.reach(head, this.turn(q * sign, this.try), t) > 0.95) best = q; }
      else if (now < 0.7) { let most = now < 0.4 ? -9 : now / 0.7 - 0.22 * best + 0.25; none = now < 0.4; if (this.fresh || none || (this.turnNo = (this.turnNo + 1) % 4) === 0) for (const q of SWING) { const r = this.reach(head, this.turn(q * sign, this.try), t), m = Math.min(r, 0.7) / 0.7 - 0.22 * q; if (r >= 0.4 && m > most) { most = m; best = q; now = r; none = false; } } }
      this.found = now; this.goal = best; if (this.fresh || Math.abs(best - this.swing) > 0.9 && !none) { this.swing = best; this.k = now; } else this.swing += clamp(best - this.swing, -1.2 * h, 2.6 * h);
    } else { this.swing *= 1 - ease(dt, 0.4); this.goal = 0; }
    // Water between them: the eye rises over it.
    this.turn(this.swing * sign, arm); let seen = wave && !s.over && this.swing === this.goal ? this.found : this.reach(head, arm, t); /* asked just now */ if (this.fresh) this.over = 0; else this.over += ((seen < 0.95 ? 1 : 0) - this.over) * ease(dt, seen < 0.95 ? 0.15 : 2.5); if (wave && !s.over && seen < 0.4 && !none && !(side && this.ahead(head, s.dir, t, com))) { this.swing = this.goal; seen = this.k = this.found; this.turn(this.swing * sign, arm); } const room = seen || Math.max(0.5, this.k); this.k += (room - this.k) * ease(dt, room < this.k ? 0.07 : 0.9); if (this.fresh) this.k = room; let k = this.k;
    // Whatever the easing above says, the eye ends in the air: first closer to the rider, though never on top of them. If no such place is left, or the rider has been out of sight for a moment, it cuts to a view from out in front of the wave and stays there for a second at least.
    let least = side && wave && !s.over ? Math.max(0.42, 2.2 / Math.hypot(arm[0], arm[1], arm[2])) : 0.42; /* so near he fills the picture, and each step of his throws it about */ const k0 = k; let x = 0, y = 0, z = 0, good = false; for (let i = 0; i < 9 && !good && k > least; i++) { x = head[0] + arm[0] * k; y = head[1] + arm[1] * k; z = head[2] + arm[2] * k; good = this.clear(x, y, z, t); if (!good) k *= 0.82; if (!good && k <= least && least > 0.42 && !this.ahead(head, s.dir, t, com)) { least = 0.42; k = k0; i = -1; } } if (good && k < this.k && !s.over) for (let g = 0.11 * k, i = 0; i < 3; i++, g /= 2) { const q = Math.min(this.k, k + g); if (this.clear(head[0] + arm[0] * q, head[1] + arm[1] * q, head[2] + arm[2] * q, t)) { k = q; x = head[0] + arm[0] * k; y = head[1] + arm[1] * k; z = head[2] + arm[2] * k; } } if (k < this.k) this.k = Math.max(0.42, k); this.blind = wave && !seen && none ? this.blind + dt : Math.max(0, this.blind - dt); if (wave && !s.over && (!good || this.blind > 0.25 || this.outside === 1)) this.outside = good && this.blind <= 0.25 ? 1 - dt : 1; else this.outside -= none || side ? dt : 4 * dt; if (this.fresh && good) this.outside = this.blind = 0; const front = this.outside > 0 && wave && !s.over; if (front) good = false;
    // After a fall it leaves the tube: out in front of the wave and above the water there, however high that is.
    if (!s.over || this.fresh) { this.turned = 0; this.short = 1; this.low = false; this.high = 0; this.calm = 0; this.hid = 0; this.tried = 0; this.since = 0; this.asks = 0; this.foam = wave && H > WORD.tall && s.lip < 0.5 && s.lip > -14 * H; } else if (this.was) { // water came between: it goes round him, by the smallest turn that shows him, and near if it must
      const eye = c.eye, soon = (this.since += dt) < WORD.secs; this.calm -= dt; const foam = this.foam && soon; if ((foam || soon && this.high) && this.asks === 0) this.tried = 2 * SWING.length - 1; /* the places over him */ if ((this.hid = this.sees(eye[0], eye[1], eye[2], com, t, this.hid || foam ? 2 : this.half) ? 0 : this.hid + dt) > (soon ? WORD.wait : 0.2) && this.calm <= 0 || foam) { let found = false; for (let i = 0; i < (soon ? WORD.tries : TRIES) && !found; i++) { const last = ++this.asks > ROUND.length, v = s.vel || this.rest, ta = t + WORD.ahead; for (let j = 0; j < 3; j++) this.then[j] = com[j] + (j === 1 ? 0 : v[j] * WORD.ahead * 0.5); const [r, g, up] = ROUND[this.tried]; this.tried = (this.tried + 1) % ROUND.length; const C = Math.cos(g), N = Math.sin(g), x1 = head[0] + (arm[0] * C - arm[2] * N) * r, z1 = head[2] + (arm[2] * C + arm[0] * N) * r; for (const y1 of up ? [Math.max(this.top(x1, z1, t) + 1.2, head[1] + Math.min(16, Math.max(up, 1.6 * H)))] : [Math.max(this.top(x1, z1, t) + 1.2, head[1] + arm[1] * r), head[1] + 0.8]) if (!found && this.clear(x1, y1, z1, t) && (foam ? up : this.sees(x1, y1, z1, com, t) && (last || this.sees(x1, y1, z1, this.then, ta)))) { found = true; this.foam = false; this.asks = 0; this.calm = soon ? WORD.calm : 1.5; this.turned = g; this.short = r; this.lift = y1; this.high = up && y1 - head[1]; this.low = y1 < head[1] + 1; } } if (found) this.hid = 0; } if (!this.hid && !this.foam) this.tried = this.asks = 0;
      if (this.turned || this.short < 1) { const C = Math.cos(this.turned), N = Math.sin(this.turned), A = arm[0], B = arm[2]; arm[0] = (A * C - B * N) * this.short; arm[2] = (B * C + A * N) * this.short; } }
    if (s.over) { const X1 = head[0] + arm[0], Z1 = head[2] + arm[2], need = this.low ? head[1] + 0.8 : Math.max(this.top(X1, Z1, t) + 1.2, head[1] + (this.high || arm[1])); if (!this.was) this.lift = Math.max(need, y); this.lift += (need - this.lift) * ease(dt, 0.5); if (this.lift < need - 0.9) this.lift = need - 0.9; x = X1; y = this.lift; z = Z1; good = this.clear(x, y, z, t); for (let i = 1; i < 10 && !good; i++) { y = this.lift + 0.8 * i; good = this.clear(x, y, z, t); if (good) this.lift = y; } /* the wave comes over the eye: up, not to another place for one picture */ } this.was = !!s.over;
    if (!good) { x = head[0] + (front ? 5.5 : arm[0] * 0.7); z = head[2] + (front ? s.dir * 3.5 : arm[2] * 0.7); y = Math.max(this.top(x, z, t) + 1.2, this.field.bottom(x, z) + 1.2, front ? head[1] + 0.6 : -99); if (!this.clear(x, y, z, t)) y += 1; }
    // Where the place it should have leaps, and it can still see him from where it was, it glides there. It cuts only when it must.
    let leapt = false; const slip = this.slip, rel = this.stay; if (!wave || s.over || this.fresh) slip[0] = slip[1] = slip[2] = 0; else { const X1 = x - a[0], Y1 = y - a[1], Z1 = z - a[2], u = Math.hypot(rel[0] - X1 - slip[0], rel[1] - Y1 - slip[1], rel[2] - Z1 - slip[2]); if (u > SLIDE * Math.max(1, Math.hypot(X1, Z1) / 7)) { slip[0] = rel[0] - X1; slip[1] = rel[1] - Y1; slip[2] = rel[2] - Z1; this.slid = 0; } if (slip[0] || slip[1] || slip[2]) { this.slid += dt; const f = 1 / 1.1, q = clamp(this.slid * f, 0, 1), g = q * q * (3 - 2 * q), p = clamp((this.slid - dt) * f, 0, 1), m = p < 1 ? (1 - g) / (1 - p * p * (3 - 2 * p)) : 0; for (let i = 0; i < 3; i++) slip[i] *= m; const step = 0.02 * Math.hypot(X1, Z1), y0 = slip[1]; let free = false; for (let i = 0; i < 4 && !free; i++) { slip[1] = y0 + i * step; /* water comes up under it: a little higher */ free = this.clear(x + slip[0], y + slip[1], z + slip[2], t) && this.sees(x + slip[0], y + slip[1], z + slip[2], com, t); } if (free) { x += slip[0]; y += slip[1]; z += slip[2]; } else { slip[0] = slip[1] = slip[2] = 0; leapt = true; } } } /* after a cut the lens and the look are right at once */ rel[0] = x - a[0]; rel[1] = y - a[1]; rel[2] = z - a[2];
    const ahead = side ? 0 : mix(2.2, 1, tall) * (1 - over) * Math.max(0, Math.cos(this.swing)) * clamp(k * 1.4, 0.3, 1), wait = this.fresh || leapt ? 1 : ease(dt, 0.12); for (let i = 0; i < 3; i++) { const q = i === 0 ? a[0] + X * ahead + (0.4 * tall * (1 - near) - near * 0.13 * back) * wave * (side ? 0 : 1) : i === 2 ? a[2] + Z * ahead : a[1] + (side ? -0.1 : mix(0.15, (0.13 - 0.45 * (s.card || 0)) * Math.abs(back), tall)) * (1 - over) - 0.3 * tall * over * Math.abs(back) * 0.62; want[i] = q - a[i]; } if (over > 0) want[1] += over * clamp(this.top(a[0], a[2], t) - a[1], -0.5, 1.2); if (over > 0 && tall < 1) { const m = 0.42 * wide * over * (1 - tall); want[0] -= (a[2] - z) * m; want[2] += (a[0] - x) * m; } // on a wide screen the card stands on the right: he goes to the left of it
    const base = Math.tan((fov + (front && side ? 0 : 14 * (1 - clamp(k, 0.3, 1)))) * Math.PI / 360), flat = Math.hypot(x - a[0], z - a[2]), off = Math.hypot(flat, y - a[1]) || 1, need = this.name === 'wide' ? 1 : mix(Math.min(1, MAN.high * (F && F.lift ? 1.2 : Math.max(0.42, flat / off) * (front && side ? 0.6 : 1) /* he crouches low there, seen from above */) / (2 * mix(MAN.least, STAND.man, this.far * slim) * off * base)), 1, over); this.zoom = this.fresh || leapt ? need : this.zoom + (need - this.zoom) * ease(dt, need < this.zoom ? 0.15 : 0.6);
    if (frame) { const ex = a[0] - x, ez = a[2] - z, d = Math.hypot(ex, ez) || 1, ux = ex / d, uz = ez / d; this.span(s, ux, uz, d); const W = wide * this.zoom, zw = FRAME.ahead * s.dir, to = ux * zw / Math.max(1, d + uz * zw), m0 = clamp((this.lo + this.hi) / 2, -FRAME.man * wide, FRAME.man * wide) * this.zoom, mid = clamp(clamp(m0, to - 0.78 * W, to + 0.78 * W), -0.78 * W, 0.78 * W) / this.zoom, high = Math.tan(fov * Math.PI / 360), me = (a[1] - y) / d, top = (a[1] - 0.8 + s.peak.y - y) / Math.max(1, d + ux * s.peak.x + uz * s.peak.z), v = clamp((me + top) / 2, me, me + FRAME.low * high) - me - (0.07 + 0.38 * (s.card || 0)) * tall; /* 0.07: his board above where the thumbs lie */ want[0] = mix(want[0], -uz * mid * d, frame); want[2] = mix(want[2], ux * mid * d, frame); want[1] = mix(want[1], v * d, frame); }
    if (side && wave) { const ex = a[0] - x, ez = a[2] - z, d = Math.hypot(ex, ez) || 1, ux = ex / d, uz = ez / d, huge = clamp((H - 7) / 4, 0, 1), lz = -s.dir * (s.lip + 2.2 * huge * H), lx = (s.lipX || 0) + (0.3 + 0.25 * slim + 0.8 * huge * (1 - slim)) * H, /* on a huge wave the lip begins far up behind him, and what one sees break is the open tube two heights of the wave further back, thrown well forward */ deep = d + ux * lx + uz * lz, c = s.lip > 0 && s.lip < 50 && deep > 1 ? (ux * lz - uz * lx) / deep : 0, pan = mix(WALL.pan, STAND.pan, slim * clamp((s.lip / Math.max(1, H) - 4) / 4, 0, 1)), to = clamp(c * 0.6, -pan * wide, pan * wide) * (1 - over) * (1 - tube), Q = slim > 0 && s.pose.board?.q, nx = Q ? s.pose.board.p[0] - a[0] + NOSE.long * (1 - 2 * (Q[1] * Q[1] + Q[2] * Q[2])) : 0, nz = Q ? s.pose.board.p[2] - a[2] + NOSE.long * 2 * (Q[0] * Q[2] - Q[3] * Q[1]) : 0, tip = (ux * nz - uz * nx) / Math.max(1, d + ux * nx + uz * nz) / this.zoom, edge = NOSE.edge * wide; /* tip: how far beside him the nose of his board stands */ let give = slim * clamp(tip - clamp(tip, to - edge, to + edge), -0.4 * wide, 0.4 * wide); if (c) { const room = NOSE.lip * wide; give = give > 0 ? clamp(give, 0, Math.max(0, c + room - to)) : clamp(give, Math.min(0, c - room - to), 0); } /* not so far that the breaking part goes out on the other side */ glide(this, 'pan', to + give, dt, 0.8); want[0] -= uz * this.pan * d; want[2] += ux * this.pan * d; }
    if (F && F.low) want[1] -= F.low * Math.tan(fov * Math.PI / 360) * Math.hypot(a[0] - x, a[2] - z) * tall * (1 - over) / this.zoom;
    // Upright, with the hand wing: he and the whole of the wing stand in the picture, side by side, and his board above the thumbs.
    if (g && this.name === 'chase' && tall > 0) { const ex = a[0] - x, ez = a[2] - z, d = Math.hypot(ex, ez) || 1, ux = ex / d, uz = ez / d, q = g.q, xx = 1 - 2 * (q[1] * q[1] + q[2] * q[2]), xz = 2 * (q[0] * q[2] - q[3] * q[1]), zx = 2 * (q[0] * q[2] + q[3] * q[1]), zz = 1 - 2 * (q[0] * q[0] + q[1] * q[1]); let lo = -0.4 / d, hi = 0.4 / d; for (let i = 0; i < 4; i++) { const u = i === 0 ? SAIL.front : i === 1 ? SAIL.back : SAIL.tip, w = i < 2 ? 0 : i === 2 ? SAIL.half : -SAIL.half, px = g.p[0] - a[0] + u * xx + w * zx, pz = g.p[2] - a[2] + u * xz + w * zz, v = (ux * pz - uz * px) / Math.max(1, d + ux * px + uz * pz); lo = Math.min(lo, v); hi = Math.max(hi, v); }
      const m = tall * (1 - over); glide(this, 'sail', clamp((lo + hi) / 2 / this.zoom, -0.75 * wide, 0.75 * wide), dt, 0.5); want[0] -= uz * this.sail * d * m; want[2] += ux * this.sail * d * m; want[1] -= SAIL.low * Math.tan(fov * Math.PI / 360) * d * m; }
    for (let i = 0; i < 3; i++) { const q = a[i] + want[i] * this.zoom; look[i] = this.fresh ? q - a[i] : look[i] + (q - a[i] - look[i]) * wait; c.target[i] = a[i] + look[i]; }
    c.near = 0.12; c.eye[0] = x; c.eye[1] = y; c.eye[2] = z; c.fov = Math.atan(base * this.zoom) * 360 / Math.PI; this.bank += (clamp(-(s.lean || 0) * 0.05, -0.04, 0.04) - this.bank) * ease(dt, 0.3); c.roll = side ? 0 : this.bank; this.fresh = false; return c;
  }
  // Behind the menus: a slow look at a place from above the water. On an upright phone the menu covers the lower part, so the wave is put in the upper part.
  idle(t, s, spin, aspect) {
    const c = this.cam, H = s.high || 1, r = Math.max(12, H * 4.2), q = 0.35 + 0.16 * Math.sin(spin * 0.07), x = s.x + r * Math.cos(q), z = s.z + s.dir * r * Math.sin(q) * 1.25; let y = Math.max(this.top(x, z, t), this.field.bottom(x, z), 0) + 1.4 + 0.42 * H; this.lift = this.fresh ? y : this.lift + (y - this.lift) * 0.03; if (this.lift < y - 0.6) this.lift = y - 0.6;
    c.eye[0] = x; c.eye[1] = this.lift; c.eye[2] = z; c.target[0] = s.x; c.target[1] = s.y + 0.4 * H - (aspect < 1 ? 0.34 * Math.hypot(x - s.x, z - s.z) : 0); c.target[2] = s.z; c.fov = aspect < 1 ? 62 : 46; c.roll = 0; this.fresh = false; return c;
  }
}
