// Thomas clips the paper cone to his belt. His right hand is free to paddle or take one fry.
// The roll stays in his left hand or between his lips until he loses it under water.
import { add, sub, scale, dot, norm } from '../math.js'; import { BI, qaxis, qrot, qmul, slerp, facing, ss, clamp, compileLater } from './body.js'; import { createDrag, DRAG } from './drag.js'; import { WATER, setAir, over } from './air.js';
const len = v => Math.hypot(...v), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), flip = p => [p[0], p[1], -p[2]];
// While he draws on it: how his left hand stands and which way the roll points. The hand goes where the roll in its fingers comes to lie between his lips; it comes from the side and from below, so that his face stays free
const DRAWS = { palm: norm([-0.35, 0.10, 0.93]), elbow: norm([0.15, -0.8, -0.75]), curl: 0.34, roll: norm([0.95, 0.06, 0.24]) };
const LIFT = 0.20; // m less than that at the end of the stroke, beside his hips: there he lifts it out first
// A hand that strokes with something in it: the lowest part of the stroke is cut off softly, dry m under the line of the hips
export const keepDry = (pose, l, dry, far) => { if (!l.hand || l.grip || !pose.hips || !pose.q) return; const B = far(pose.hips), n = qrot(pose.q, [0, 1, 0]), f = qrot(pose.q, [1, 0, 0]), h = l.hand, x = h[0] - B[0], z = h[2] - B[2], y = B[1] - (x * n[0] + z * n[2]) / Math.max(0.3, n[1]) - dry + LIFT * ss(0.55, 0.05, x * f[0] + (h[1] - B[1]) * f[1] + z * f[2]), d = h[1] - y; l.hand = [h[0], y + (d > 0.08 ? d : d < -0.08 ? 0 : (d + 0.08) ** 2 / 0.32), h[2]]; };
const TAKE = 0.26, BACK = 0.34, WAIT = 0.55; // s: to the place, from it again, and how long after he stood up
// For anything a rider has of his own (theirs.js too). free: may his hands hold it, in this pose?   place: a place of the resting body, in the world now
export const free = pose => { const m = pose.mode || 'stand'; return m === 'stand' || m === 'tow' || m === 'fallen' || !!pose.bar; };
// Only the settled passenger may let go of the right loop. The driver,
// a swimmer, a hand-off and the slap on the sled have no departure time.
export function passenger(p, a) {
  return p.away !== undefined && p.mode === 'prone' && p.hands?.[0] && p.hands[1] &&
    !p.bar && !p.limbs && !p.rows && !p.touch && !a.L.grip && !a.R.grip ? p.away - 0.9 : null;
}
export const place = (fig, s, b, p) => { const i = BI[b], by = fig.rig.by ? fig.rig.by[i] : 1; return add(s.o[i], qrot(s.q[i], scale(sub(p, fig.rig.org[i]), by))); };
// Putting it away and taking it again. o.at: 1 it is put away, 0 he has it; o.g: how far the hand is on its way there; o.k: the change from one to the other. want: where it should be; held: the hand holds a bar and cannot go; since: s in this pose
export const moves = (o, want, held, on, dt, since) => { if (!on || o.at === undefined) { o.at = o.k = want; o.g = 0; } const goes = want !== o.at && (want || held || since > WAIT); if (goes && held) o.at = want; o.g = clamp(o.g + (goes && !held ? dt / TAKE : -dt / BACK), 0, 1); if (goes && o.g >= 1) o.at = want; o.k = clamp(o.k + (o.at ? dt : -dt) / 0.10, 0, 1); return o; };
// Thomas alone. A fall is often still drawn as 'fallen' while he swims up.
// Count time only in the close underwater view, once through the white veil.
// These timings, slip, rise speeds and lifetimes are visual estimates.
const LET_GO = 1.05, LEAK = [0.14, 0.38, 0.53, 0.87, 1.26, 1.45, 1.84, 2.30, 2.92, 3.65];
const current = w => [w.u, w.v, w.w];
const submerged = w => !w.air && w.depth > 0.035 && Number.isFinite(w.u + w.v + w.w);
// Relax the release velocity relative to the water, never add his whole speed to the current.
function freed(p, was, dt, water, out) {
  const v = was && dt > 0 ? sub(scale(sub(p, was), 1 / dt), current(water)) : [0, 0, 0];
  return { p: [...p], slip: add(out, scale(v, 0.65 / Math.max(0.65, len(v)))), age: 0 };
}
function drift(f, dt, u, rise, hips) {
  const decay = Math.exp(-9 * dt);
  for (let i = 0; i < 3; i++) {
    f.p[i] += (u[i] + (i === 1 ? rise : 0)) * dt + f.slip[i] * (1 - decay) / 9;
    f.slip[i] *= decay;
  }
  f.age += dt;
  return f.age < 2.3 && len(sub(f.p, hips)) < 2.2;
}
class Swim {
  chips = [];
  roll = null;
  lost = false; seen = 0; strokes = 0; next = 0; far = 0;
  sea = null;
  last = NaN; dt = 0;
  hand = null; rim = null;
  water = {};
  eye = [];
  visible = false; swimming = false; released = 0;
  reset() {
    this.chips.length = 0; this.roll = this.hand = this.rim = null;
    this.lost = false; this.released = this.next = this.seen = this.strokes = 0; this.last = NaN;
  }
  watch(t, sea, hips, eye, white, pace, swimming, fresh) {
    const dt = t - this.last;
    if (fresh || !(dt >= 0 && dt < 0.25)) this.reset();
    this.dt = Number.isNaN(this.last) ? 0 : dt; this.last = t;
    this.eye = eye; this.far = sea ? len(sub(eye, hips)) : 0;
    this.sea = sea && this.far <= 9 ? sea : null;
    if (!this.sea) {
      this.chips.length = 0; this.roll = this.hand = this.rim = null;
      if (!this.lost) this.seen = 0;
      return;
    }
    if (this.lost && !this.roll && !this.chips.length && this.next >= LEAK.length) this.dt = 0;
    if (this.dt <= 0) return;
    const w = this.water = this.sea.water(hips[0], hips[1], hips[2], t, this.water);
    this.visible = submerged(w) && w.depth > 0.18 && white < 0.45;
    this.swimming = this.visible && swimming;
    if (this.visible) {
      // Plunge can fast-forward a long hold-down. The gesture needs viewing
      // time, while the water and loose objects still use the wave clock.
      const viewed = this.dt / Math.max(1, pace);
      this.seen += viewed;
      // A dry rim waits. No backlog of fries when it dips back in.
      if (swimming && this.next < LEAK.length) this.strokes = Math.min(LEAK[this.next], this.strokes + viewed);
    }
  }
  // Give a hand behind his head or trunk another fraction of a stroke to
  // clear it. This is only a line-of-sight estimate in the existing camera.
  clear(s, hand) {
    if (this.seen >= LET_GO + 0.4) return true;
    const ray = norm(sub(this.eye, hand)), dir = qrot(s.q[BI.heldL], [0, 1, 0]);
    const behind = (p, r) => {
      const d = sub(p, hand), along = dot(d, ray);
      return along > 0 && dot(d, d) - along * along < r * r;
    };
    return Math.abs(dot(dir, ray)) < 0.88 && !behind(s.head, 0.12) &&
      !behind(mix(s.neck, s.hips, 0.3), 0.2) && !behind(mix(s.neck, s.hips, 0.8), 0.16);
  }
  // Solve the hand first. Take both world transforms from the same picture.
  step(s, rim, axis, fill, inHand) {
    const { sea, dt, water, chips, seen } = this;
    if (!sea || !(dt > 0)) return;
    const i = BI.heldL, hand = s.o[i], at = p => sea.water(p[0], p[1], p[2], this.last);
    if (this.roll) {
      const r = this.roll, w = at(r.p);
      if (!submerged(w) || !drift(r, dt, current(w), 0.16, s.hips)) this.roll = null;
      else r.q = qmul(qaxis([0.6, 0, 0.8], 1.5 * dt), r.q);
    } else if (!this.lost && inHand && seen >= LET_GO && this.visible && this.clear(s, hand)) {
      const w = at(hand);
      if (submerged(w)) {
        const away = norm(sub(hand, s.hips));
        this.roll = { ...freed(hand, this.hand, dt, w, scale(away, 0.45)), q: [...s.q[i]] };
        this.lost = true; this.released = seen;
      }
    }
    // One local flow sample for this small cluster. Never send a submerged fry
    // through the airborne toss or snap it onto the surface above his head.
    const u = current(water);
    for (let j = chips.length; j--;) {
      const f = chips[j];
      if (!submerged(water) || !drift(f, dt, u, f.rise, s.hips) || f.p[1] > s.hips[1] + water.depth) chips.splice(j, 1);
      else f.d = qrot(qaxis(f.spin, 1.8 * dt), f.d);
    }
    if (this.swimming && this.next < LEAK.length && this.next < Math.round(LEAK.length * fill) && this.strokes >= LEAK[this.next]) {
      const w = at(rim);
      if (submerged(w)) {
        const a = 2.4 * this.next++, spin = [Math.sin(a), 0, Math.cos(a)], d = norm(add(axis, scale(spin, 0.45)));
        chips.push({ ...freed(rim, this.rim, dt, w, scale(d, 0.68)), d, spin, rise: 0.19 + 0.04 * spin[0], l: 0.048 + 0.006 * spin[2] });
      }
    }
    this.hand = hand; this.rim = rim;
  }
  // The roll has its own bone at every detail level. Keep the original mesh
  // and paper material in the figure draw. Collapse only that bone when gone.
  finish(fig) {
    if (!this.lost) return;
    const k = BI.heldL * 12;
    if (!this.roll) { fig.m.fill(0, k, k + 12); return; }
    // A centimetre spans half a pixel at the far end of Plunge on a phone.
    // Give the loose paper some breadth, preserving its axis and both ends.
    const width = 1 + 0.5 * ss(2.5, 4.5, this.far) * ss(0, 0.12, this.roll.age);
    const o = fig.rig.org[BI.heldL], m = fig.m;
    for (let j = k; j < k + 12; j += 4) {
      m[j + 3] -= (width - 1) * (m[j] * o[0] + m[j + 2] * o[2]);
      m[j] *= width; m[j + 2] *= width;
    }
  }
}

// One rigid frame for the webbing, the sleeve and the existing paper cone.
// In his waist axes, +x is forwards and +z is his right.
export const POUCH = { belt: [0, 1.034, 0], pocket: [0.018, -0.022, 0.220], tilt: qaxis([1, 0, 0], 0.12) };
const FIRST = 3.2, PICK = 0.55, LIPS = 1.24, GONE = 1.55, DONE = 2.48;
class Munch {
  wait = FIRST;
  age = 0;
  taken = 0;
  before;
  belt = null;
  fry = null;
  lips;
  constructor(lips) { this.lips = lips; }
  ask(fig, pose, a, dt, on, keep, busy, left, far) {
    const l = a.R, s = fig.solved;
    if (this.age) keep.bite = [0, 0];
    if (!on) { this.wait = FIRST; this.age = this.taken = 0; this.before = undefined; }
    const ride = passenger(pose, a);
    if (ride !== null) {
      // One fry, also if the same frame is drawn twice or the film seeks
      // into the middle of the bite. Never refill a cone emptied in the swim.
      this.before ??= this.taken;
      const has = left > this.before / 18;
      this.taken = this.before + +(has && ride >= PICK);
      this.age = has && ride > 0 && ride < DONE && !fig.from ? ride : 0;
      if (!this.age) return;
      this.pouch(fig, s, fig.rig.by?.[BI.handR] || 1);
    } else {
      this.before = undefined;
      // The normal wrist target and the previous rim must both clear the water.
      // Leave the solver's physical grip, stance, support and gaze alone.
      if (!on || !s || !keep.rim || !l.hand || !pose.feet?.[0] || !pose.feet[1] || (pose.mode || 'stand') !== 'stand' || pose.flies || pose.deep ||
          pose.hands || pose.bar || pose.rows || pose.limbs || pose.touch || pose.wall || pose.cup || (pose.style && pose.style !== 'trim') || l.grip || a.L.grip ||
          busy || fig.from || (pose.rest || 0) > 0 || pose.mood === 'panic' || a.eff > 0.85 ||
          (pose.face && (over(pose.face, l.hand) < 0.54 || over(pose.face, add(a.hips, sub(keep.rim, s.hips))) < 0.36))) {
        if (this.age) this.wait = FIRST;
        this.age = 0;
        return;
      }
      if (!this.age) {
        if (!(keep.fill > 0) || a.eff > 0.58) return;
        this.wait = Math.max(0, this.wait - dt);
        if (this.wait) return;
      }
      const prev = this.age, t = prev + dt;
      this.age = t;
      if (t >= DONE) { this.age = 0; this.wait = 12; return; }
      if (prev < PICK && t >= PICK) this.taken++;
    }
    const t = this.age;
    // Last frame's grasp measured from the hips, carried forward with him.
    // Subtract wrist-to-grasp, since the arm asks for the wrist, not the palm.
    const arm = ss(0, PICK - 0.07, t) * ss(2.15, GONE, t), lift = ss(PICK + 0.06, LIPS, t);
    if (arm) {
      const head = s.q[BI.head], C = v => qrot(a.chest, v);
      const sled = ride !== null, size = fig.rig.by?.[BI.handR] || 1;
      const edge = sled ? add(s.o[BI.heldR], qrot(s.q[BI.heldR], [0, 0.135 * size, 0])) : keep.rim;
      const rim = add(edge, qrot(s.q[BI.heldR], [0.018, 0.031, 0.022]));
      const push = ss(LIPS + 0.02, GONE, t) * ss(1.84, GONE, t);
      // When he looks over the pouch his lips approach that shoulder. Bring
      // the fry in from the front of his chest so the elbow can still fold.
      const right = ss(0, 0.65, dot(qrot(head, [1, 0, 0]), C([0, 0, 1])));
      const offset = mix(qrot(head, [0.073, -0.037, 0.033]), C([0.087, -0.018, 0.011]), right);
      const mouth = add(place(fig, s, 'head', this.lips), scale(offset, 1 - (0.32 - right * 0.25) * push));
      const arch = Math.sin(Math.PI * lift);
      if (sled) {
        // The chest is now nearly horizontal. Sweep round the shoulder,
        // keeping the elbow and paper clear of the deck as the wrist passes it.
        const boat = v => qrot(pose.q, v), round = 4 * arm * (1 - arm) * (1 - lift);
        const ahead = add(s.hips, boat([0.71, 0, 0.50]));
        const reach = mix(mix(rim, ahead, ss(0, 0.8, lift)), mouth, ss(0.22, 1, lift));
        const goal = add(mix(s.joints.R.grip, reach, arm), boat([0, 0, 0.20 * round]));
        l.grip = far(goal);
        l.hand = far(add(goal, sub(s.joints.R.wrist, s.joints.R.grip)));
        l.elbow = norm(mix(l.elbow, boat([0, 1.3, 1]), arm));
        l.palm = norm(mix(l.palm, boat([-0.5, -0.5, -1]), arm));
      } else {
        const reach = add(mix(rim, mouth, lift), C([0.16 * arch, 0.047 * arch, 0.096 * arch]));
        const at = add(a.hips, scale(sub(add(reach, sub(s.joints.R.wrist, s.joints.R.grip)), s.hips), 1 / (fig.rig.size || 1)));
        l.hand = mix(l.hand, at, arm);
        l.elbow = norm(mix(l.elbow, C(mix([-0.28, -0.42, 1], [0.13, -1, 0.64], lift)), arm));
        l.palm = norm(mix(l.palm, C(mix([-0.1, -0.84, -0.5], [-0.5, 0.2, -1], lift)), arm));
      }
      l.curl += (0.12 + 0.40 * ss(0.35, PICK, t) * ss(1.77, GONE, t) - l.curl) * arm;
    }
    const open = ss(0.98, LIPS, t) * ss(GONE + 0.07, GONE - 0.09, t), chew = ss(GONE, 1.72, t) * ss(DONE, 2.28, t);
    keep.bite = open > chew ? [0.155, open] : [0.006 - 0.049 * Math.cos(16 * (t - GONE)), chew];
  }
  pouch(fig, s, size) {
    const q = s.q[BI.waist], p = place(fig, s, 'waist', POUCH.belt);
    // Allow for the 24 mm of impact foam. Move the pocket with its straps,
    // leaving the paper, fries and spill radius at their original size.
    const web = size * (fig.vest ? 1.14 : 1);
    this.belt = { kind: 'band', p, q, size: web };
    s.o[BI.heldR] = add(p, qrot(q, scale(POUCH.pocket, web)));
    s.q[BI.heldR] = qmul(q, POUCH.tilt);
  }
  set(fig, s, size) {
    this.pouch(fig, s, size);
    const q = s.q[BI.waist];
    this.fry = null;
    const t = this.age;
    if (t < PICK || t >= GONE) return;
    const g = s.joints.R.grip, lips = place(fig, s, 'head', this.lips);
    const up = qrot(s.q[BI.heldR], [0, 1, 0]), d = norm(mix(up, norm(sub(lips, g)), ss(PICK + 0.06, LIPS - 0.06, t)));
    const bite = ss(LIPS + 0.02, GONE, t), out = ss(PICK, PICK + 0.18, t);
    this.fry = { kind: 'fry', p: mix(g, lips, 1.12 * bite), q: facing(qrot(q, [0, 0, 1]), d), size: size * (0.64 + 0.36 * out - 0.52 * bite) };
  }
}

export function createKeep(gl, { mouth, point = [0, 0, 0], art }) {
  const up = norm([0.82, -0.16, -0.46]), rest = add(mouth, scale(up, 0.030)), draw = add(mouth, scale(DRAWS.roll, 0.026));
  const munch = new Munch(add(mouth, [0, 0, 0.024])), T = { roll: { S: 'L' } };
  let stock = 1, mode0 = '', since = 9, lit = 1, deep = false, D = null, vao = null, tip = null, t = 0, q0 = null, fromWrist = [0, 0, 0] /* from his left wrist to what its fingers hold */; const drag = createDrag(), swim = new Swim();
  const keep = {
    passenger: true, glow: 1, bite: [0, 0], drag, swim, T, munch,
    // The gulls count eighteen in a full cone (fries.js). An external refill replaces the stock.
    get fill() { return Math.max(0, stock - munch.taken / 18); },
    set fill(n) { stock = n; munch.taken = 0; },
    rim: null, axis: null, tip: null, dir: null, wide: 0.054, // rim, axis: the middle of the cone's rim and the way it opens, wide: its radius; tip, dir: the end that burns and the way it points; all in the world. fill: how much is left in the cone, 1 to 0
    heap() {
      const left = Math.max(0, keep.fill - swim.next / LEAK.length);
      return left >= 1 ? [0, 0, 0, 0] : [...point, left > 0 ? 0.55 + 0.45 * left : 0.001];
    },
    // Before the limbs are worked out: which hand goes where. a: what aim() asks for, far(p): a place in the world as aim() knows it
    ask(fig, pose, a, dt, on, far) {
      const m = pose.mode || 'stand', may = free(pose) || !!swim.sea || swim.lost; since = on ? m === mode0 ? since + dt : 0 : 9; mode0 = m; deep = !!pose.deep; if (deep) lit = 0; else if (m !== 'fallen' && m !== 'swim' && !(pose.wet > 0.95)) lit = Math.min(1, on ? lit + dt / 0.5 : 1);
      { const b = dt > 0 ? pose.beat ?? dt : 0, q = pose.q || [0, 0, 0, 1]; let d = 1; if (q0) d = Math.abs(q[0] * q0[0] + q[1] * q0[1] + q[2] * q0[2] + q[3] * q0[3]); q0 = [...q]; if (!on) drag.stop(); drag.step(b, { rest: pose.bar ? 0 : pose.rest || 0, turn: b > 0 ? 2 * Math.acos(Math.min(1, d)) / b : 0, ready: lit > 0.9 && (m === 'stand' || m === 'tow') /* not while he strokes: he needs his breath */ && (T.roll.k === 0 || T.roll.k === 1), lips: T.roll.at === 1 }); }
      const o = T.roll, l = a.L, held = !!l.grip || !!(pose.limbs && pose.hands);
      moves(o, may ? 0 : 1, held, on, dt, since);
      munch.ask(fig, pose, a, dt, on, keep, !!(o.k || o.g || drag.arm || Number.isFinite(drag.breath) || swim.lost), stock - swim.next / LEAK.length, far);
      const open = swim.lost ? swim.sea ? ss(0, 0.18, swim.seen - swim.released) : 1 : 0;
      if (open === 1) return;
      const h = !o.at ? ss(0, 1, drag.arm) : 0, g = Math.max(ss(0, 1, o.g), h);
      if (g > 0 && fig.solved && l.hand && (!held || h > 0)) {
        const to = far(place(fig, fig.solved, 'head', rest)), sh = far(fig.solved.joints.L.shoulder), d = sub(to, sh);
        l.hand = mix(l.hand, h > 0 ? far(sub(place(fig, fig.solved, 'head', draw), fromWrist)) : add(sh, scale(d, Math.max(0.2, len(d) - 0.085) / len(d))), g);
        if (held) l.hold = 1 - g;
        if (h > 0) {
          l.palm = norm(mix(l.palm, qrot(fig.solved.q[BI.head], DRAWS.palm), h));
          l.elbow = norm(mix(l.elbow, qrot(a.chest, DRAWS.elbow), h));
          l.curl += (DRAWS.curl - l.curl) * h;
        }
      }
      if (!o.at && !held && !(h > 0)) {
        const palm = norm(add(scale(l.palm, 0.25), qrot(a.chest, [0.05, -0.55, 0.8])));
        l.palm = open ? norm(mix(palm, l.palm, open)) : palm;
        const loosen = 0.35 * ss(LET_GO - 0.14, LET_GO, swim.seen), relax = loosen + (1 - loosen) * open;
        l.curl = Math.max(l.curl, 0.34) * (1 - relax) + l.curl * relax;
      }
    },
    set(fig, pose, s) {
      const size = fig.rig.by?.[BI.handR] || 1;
      munch.set(fig, s, size);
      const bar = !!pose.bar || (pose.mode === 'tow' && !!pose.hands), apart = sub(s.joints.R.grip, s.joints.L.grip);
      const away = scale(apart, (1 - ss(0, 1, drag.arm)) / Math.max(0.05, len(apart)));
      // Still between the left fingers. Against a bar it stands up from the fist.
      const i = BI['fingL'], q = s.q[i], d = flip(fig.rig.dir), n = flip(palm(fig.rig)), f = flip(fig.rig.stem);
      const offset = scale(add(scale(d, 0.020), scale(f, 0.011)), fig.rig.by?.[i] || 1);
      const axis = qrot(q, add(add(scale(n, -1), scale(f, 0.35)), scale(d, 0.30)));
      const roll = { q: facing(qrot(q, f), bar ? add(axis, add([0, 1.6, 0], scale(away, -1.1))) : axis), p: add(s.o[i], qrot(q, offset)) };
      fromWrist = sub(roll.p, s.joints.L.wrist);
      const drawing = !T.roll.at && drag.arm > 0, w = Math.max(ss(0, 1, T.roll.k ?? 0), ss(0.72, 1, drag.arm));
      s.q[BI.heldL] = w ? slerp(roll.q, qmul(s.q[BI.head], facing([0, 1, 0], drawing ? DRAWS.roll : up)), w) : roll.q;
      s.o[BI.heldL] = w ? mix(roll.p, place(fig, s, 'head', drawing ? draw : rest), w) : roll.p;
      if (!munch.age) { const o = ss(0, 0.2, drag.breath) * ss(DRAG.blow, DRAG.blow - 0.3, drag.breath); keep.bite = w >= o ? [-0.035, w] : [-0.028, o]; } // his jaw, and how much it is kept there: shut on what is between his lips, a little open when he breathes out
      t = pose.t || 0; const v = len(fig.wind || [0, 0, 0]); keep.glow = lit * (0.30 + 0.70 * ss(2, 15, v)) * (0.86 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)) + 0.9 * lit * drag.pull;
      keep.axis = qrot(s.q[BI.heldR], [0, 1, 0]);
      keep.rim = add(s.o[BI.heldR], scale(keep.axis, 0.135 * size));
      keep.wide = 0.054 * size;
      swim.step(s, keep.rim, keep.axis, keep.fill, !T.roll.k && !T.roll.at);
      if (swim.roll) { s.o[BI.heldL] = swim.roll.p; s.q[BI.heldL] = swim.roll.q; }
      if (swim.lost && !swim.roll) { tip = keep.tip = keep.dir = null; keep.glow = 0; return; }
      tip = add(s.o[BI.heldL], qrot(s.q[BI.heldL], [0, 0.082 * size, 0])); keep.tip = tip; keep.dir = qrot(s.q[BI.heldL], [0, 1, 0]);
    },
    draw(view) {
      const { belt, fry } = munch;
      if (art && belt && len(sub(view.eye, belt.p)) < 45) art.draw(view, fry ? [belt, fry] : [belt]);
      if (!gl || !tip || !deep || swim.lost) return; /* above the water nothing: smoke was tried twice and never looked like any */ if (!vao) { vao = gl.createVertexArray(); compileLater(gl, VS, FS).then(P => { D = P; }, () => {}); } if (!D || len(sub(view.eye, tip)) > 26) return;
      const { p, u } = D; gl.useProgram(p); setAir(gl, u, view); /* drawn as near as he is himself, or his face would cover what is before it */ gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform1f(u.uExp, view.exposure ?? 0.92);
      gl.uniform3fv(u.uTip, tip); gl.uniform1f(u.uT, t % 1000);
      gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 42); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    },
    dispose() { art?.dispose(); if (vao) gl.deleteVertexArray(vao); if (D) gl.deleteProgram(D.p); D = vao = null; }
  };
  return keep;
}
const palm = rig => norm(sub(sub(rig.thumb.grip, rig.J.wrist), scale(rig.dir, dot(sub(rig.thumb.grip, rig.J.wrist), rig.dir))));
// Under water: a few bubbles from the end that went out. No corners are stored: the vertex number says which.
const VS = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uEye,uTip;uniform float uT;out float vA;out vec2 vC;
${WATER}
void main(){int k=gl_VertexID/6,c=gl_VertexID%6;vec2 e=vec2(c==1||c==2||c==4?1.:-1.,c==2||c==4||c==5?1.:-1.);float f=float(k),a=fract(uT*(.55+.07*f)+f*.37),r=.0035+.0045*fract(f*.618);vec3 p=uTip+vec3(.03*sin(uT*5.+f*2.),.42*a,.03*cos(uT*4.3+f*3.))*vec3(a+.2,1.,a+.2),V=normalize(uEye-p),R=normalize(cross(vec3(0,1,0),V)+1e-5);p+=(R*e.x+cross(V,R)*e.y)*r;vC=e;vA=.55*sin(3.1416*a);gl_Position=seen(uVP,p,uEye,0.);}`;
const FS = `#version 300 es
precision highp float;in float vA;in vec2 vC;uniform vec3 uSky,uSunCol;uniform float uExp;out vec4 o;void main(){float r=length(vC);if(r>1.)discard;float a=vA*(.25+.75*smoothstep(.55,.95,r));vec3 c=(uSky*.55+uSunCol*.30)*uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a);}`;
export const bubbles = [VS, FS];
