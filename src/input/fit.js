// What the schemes ask for, cut to what the rider of src/ride/ can stand on. Measured there, not guessed: how far he can lean at each speed, how far his weight can go forward, which part of the wing hand's travel pulls.
// The stand-in (src/input/standin.js) forgives more and rides without this.
import { clamp, mix, wrap } from './intent.js';
const line = (x, a, b, u, v) => mix(u, v, clamp((x - a) / (b - a), 0, 1));
export const EMPTY = 0.05, PULL_IN = 1.3; // the wing hand let go; and how fast it may pull in, full travels a second. Faster and his feet slip. Letting go is always at once
// The most lean at full thumb while his reflexes hold him. A slow board carries no lean.
// B: how much of the lean he holds by himself. With less of it the same thumb leans him further, so half the thumb turns as hard.
export const mostRoll = (kind, U, B = 1) => (kind === 'surf' ? line(U, 6, 11, 0.25, 1) * line(B, 0.6, 1, 0.45, 1) : line(U, 5, 9, 0.5, 0.9) * (kind === 'wing' ? line(B, 0.6, 1, 0.7, 1) : 1));
export const mostFore = (kind, U, x) => kind !== 'surf' ? 1 : x > 0 ? line(U, 9, 15, 0.45, 0.25) : 0.45;
// On a breaking wave a thumb held to one side turns him right round into the lip: that, not the lean, is what throws a player who touches the screen. So with help the course has an end on each side, and he straightens up there by himself.
// c.wave: { dir: the way the wave runs, radians, speed: how fast, open: +1 or -1, the side that is still unbroken (rider's right is +), 0 unknown }. Only given on a wave. calm: share of the thumb that counts while he gets up (c.mode prone or popup) and as he comes to stand; soon, lain: s until all of it counts, from the rope and from lying down; back: rad past straight in, toward the breaking side; lean: most weight on the tail; wide: rad to each side however slow he is; more: of the angle at which he still keeps up with the crest; fore, legs: shares of weight and crouch that count; k, d: how firmly he straightens up
export const COURSE = { calm: 0, soon: 2, lain: 3, back: -0.15, lean: 0.12, wide: 0.2, more: 1, k: 0.9, d: 0.25, fore: 0.3, legs: 0.15 };
export const FLYING = { roll: 0.2, fore: 0.12, legs: 0.1 }; // on a foil at the speed of a wave the same thumb does far more, so with help only this share of its lean, height and crouch counts
// A surf foil on flat water and full help: shares of lean, weight and crouch that count, and wade: m/s through the water between which they begin to. The glide after the rope is short, and a thumb still held when the board comes down tips him. With less than this a thumb turns him no more than none does.
export const GLIDE = { roll: 0.6, fore: 0.2, legs: 0.5, wade: [4, 6] };
// On open water with the wing and full help. roll, fore: shares of lean and weight. slow: s after which a braced crouch is let go again: held low all the time by the power thumb he falls, while a quick stroke still pumps. turn: rad from where the thumb went down to where a full thumb ends its turn; press again to turn further. k, d, back: how firmly it ends there. deep: rad from dead downwind (c.down, the heading the wind blows to) past which a held thumb turns him no further: there he runs with the wind, the wing has nothing left to pull with and he drops off the foil. wade: m/s through the water (c.water) between which a held lean starts to count: slow and off the foil it only tips him. knees: the most he pulls while he kneels and rises. tilt: how far he cants the wing up while he does, and down from 1 s after he stands until he is fast enough to fly: he gets up far more often so (of 16 seas at 18 kn without gusts, 0 -> 9 from the knees, 14 -> 16 standing; in gusts far fewer). lift: m/s, between which the wing's pull goes from all there is to what he can hold.
export const WINGED = { roll: 0.7, fore: 0.3, slow: 0.5, turn: 0.4, k: 1.5, d: 0.5, back: 0.15, deep: 0.95, wade: [2.5, 4.5], lift: [5, 7], knees: 0.4, tilt: 0.4 };
function winged(o, c, m, dt, help, thumb) {
  const W = WINGED, low = o.crouch - 0.35, h = Number.isFinite(c.heading) ? c.heading : 0, side = Math.abs(thumb) < 0.12 ? 0 : Math.sign(thumb), was = m.head ?? h;
  m.legs = (m.legs ?? low) + (low - (m.legs ?? low)) * (1 - Math.exp(-dt / W.slow)); o.crouch -= help * m.legs; o.fore *= mix(1, W.fore, help);
  m.head = h; m.rate = (m.rate ?? 0) + ((dt > 0 ? wrap(h - was) / dt : 0) - (m.rate ?? 0)) * (1 - Math.exp(-dt / 0.1)); if (side !== m.side) { m.side = side; m.from = h; }
  const down = c.mode === 'kneel' || c.mode === 'popup'; m.stood = down ? 0 : c.mode === undefined ? 0 : (m.stood ?? 0) + dt; const tilt = down ? W.tilt : m.stood > 1 ? -W.tilt * line(c.speed ?? 9, W.lift[0], W.lift[1], 1, 0) : 0; o.wingTilt = clamp(o.wingTilt + help * tilt);
  const carried = Number.isFinite(c.water) ? line(c.water, W.wade[0], W.wade[1], 0, 1) : 1, roll = o.roll * W.roll * carried; let left = W.turn * Math.abs(thumb) - side * (wrap(h - m.from) + W.d * m.rate);
  if (Number.isFinite(c.down)) { const off = wrap(h - c.down); if (side * off < 0) left = Math.min(left, Math.abs(off) - W.deep - side * W.d * m.rate); }
  o.roll = mix(o.roll, side ? side * clamp(W.k * left, -W.back, Math.abs(roll)) : roll, help);
}
// Where he looks has the same two ends as a held lean, or a thumb held to the side would turn him round to face the sea. B: help holding the bank, as in fit().
const LOOKS_BACK = 0.15; // rad past straight in, toward the breaking side
export function ended(look, c, B) { const off = wrap(look - c.wave.dir), end = COURSE.wide + COURSE.more * Math.acos(clamp(c.wave.speed / Math.max(c.speed || 0, 0.1), 0, 1)), open = c.wave.open || 0; return c.wave.dir + off + line(B, 0.6, 0.9, 0, 1) * (clamp(off, open > 0 ? -LOOKS_BACK : -end, open < 0 ? LOOKS_BACK : end) - off); }
export function onCourse(roll, c, m, dt, help) {
  const off = wrap(c.heading - c.wave.dir), was = m.off ?? off; m.off = off; m.turn = (m.turn ?? 0) + ((dt > 0 ? wrap(off - was) / dt : 0) - (m.turn ?? 0)) * (1 - Math.exp(-dt / 0.06));
  const end = COURSE.wide + COURSE.more * Math.acos(clamp(c.wave.speed / Math.max(c.speed, 0.1), 0, 1)), back = COURSE.d * m.turn, open = c.wave.open || 0, to = clamp(roll, COURSE.k * ((open > 0 ? -COURSE.back : -end) - off) - back, COURSE.k * ((open < 0 ? COURSE.back : end) - off) - back); return mix(roll, clamp(to, -0.5, 0.5) === to ? to : Math.sign(to) * Math.max(0.5, Math.min(Math.abs(to), Math.abs(roll))), help);
}
// The wing hand, 0..1 as the thumb asks, to the ride's sheet. S: how much the rider trims by himself. Without it the wing pulls nothing below about 0.5 and throws him by 0.8. With S over 0.7 he trims so well that a full pull throws him, so it is cut.
export function sheetFor(p, S) { const u = clamp((p - 0.15) / 0.85, 0, 1), lo = line(S, 0.5, 1, 0.5, 0.2), hi = line(S, 0.6, 0.75, 0.68, 0.5); return EMPTY + (lo - EMPTY) * Math.min(1, u / 0.12) + (hi - lo) * u; }
// Lying down (measured on even slopes, docs/CONTROLS.md): slow, a leg dragged while he leans turns the board over, and so does a full lean; braking takes the lean's place; a full shift to the nose at low speed puts it under. With few reflexes too, for no thumb can want any of that.
export const LYING = { roll: 0.65, slow: 0.5, fore: [0.4, 0.8], leg: 0.6, brake: 0.4 };
export function lying(o, c) {
  const L = LYING, U = Math.max(0, Number.isFinite(c.speed) ? c.speed : 0), fast = line(U, 4, 7, 0, 1), down = clamp((o.crouch - 0.35) / 0.65, 0, 1), lean = Math.abs(o.roll); o.fore = clamp(o.fore, -1, mix(L.fore[0], L.fore[1], fast)); o.roll *= mix(mix(L.slow, L.roll, fast), L.brake, down);
  o.twist *= L.leg * mix(1 - lean, 1 - 0.5 * lean, fast); return o;
}
// o: a scheme's intent, changed in place. own: the twist is an axis of its own in this scheme, not shoulders that follow the lean. m: memory. c.tack: +1 with the wind from the right, -1 from the left.
export function fit(o, c, m, dt, own = false) {
  if (c.kind === 'lie') return lying(o, c);
  const U = Math.max(0, Number.isFinite(c.speed) ? c.speed : 0), foil = c.kind !== 'surf', held = Math.min(1, o.assist.G / 0.3); // with few reflexes the thumb is his balance and needs all its reach
  const thumb = o.roll; o.roll *= mix(1, mostRoll(c.kind, U, o.assist.B), held); o.fore *= mostFore(c.kind, U, o.fore);
  if (c.wave) { const help = held * line(o.assist.B, 0.6, 0.9, 0, 1), hand = Math.min(1, Math.abs(thumb) / 0.15); // no thumb, no steering: then he rides exactly as the game has tried it before
    if (foil) { o.roll *= mix(1, FLYING.roll, help); o.fore *= mix(1, FLYING.fore, help); o.crouch = mix(o.crouch, mix(0.4, o.crouch, FLYING.legs), help); } if (c.mode === 'prone') m.lay = true; else if (c.mode === 'tow') m.lay = false; m.up = c.mode === 'prone' || c.mode === 'popup' || c.mode === 'tow' ? 0 : Math.min(1, (m.up ?? 0) + dt / (m.lay ? COURSE.lain : COURSE.soon)); const share = mix(1, mix(COURSE.calm, 1, m.up), help); o.fore *= share; o.twist *= share; if (!foil) { o.fore *= mix(1, COURSE.fore, help); o.crouch = mix(o.crouch, mix(0.4, o.crouch, COURSE.legs * share), help); } o.roll = share * onCourse(o.roll, c, m, dt, help * hand); if (!foil) o.fore = Math.max(o.fore, mix(-1, -COURSE.lean, help)); }
  if (c.wave && o.look !== null) { const ends = ended(o.look, c, o.assist.B); if (held === 1) o.look = ends; }
  if (c.kind === 'surffoil' && !c.wave) { const help = held * line(o.assist.B, 0.6, 0.9, 0, 1); const fast = Number.isFinite(c.water) ? line(c.water, GLIDE.wade[0], GLIDE.wade[1], 0, 1) : 1; o.roll *= mix(1, GLIDE.roll * fast, help); o.fore *= mix(1, GLIDE.fore * fast, help); o.crouch = mix(o.crouch, mix(0.4, o.crouch, GLIDE.legs), help); }
  if (c.kind === 'wing' && !c.wave) winged(o, c, m, dt, held * line(o.assist.B, 0.6, 0.9, 0, 1), thumb);
  o.twist *= own ? (foil ? 0.3 : 0.6) : foil ? 0 : 0.25; // on a foil, shoulders that turn with every lean throw him
  if (c.kind === 'wing') { o.wingYaw *= c.tack < 0 ? -1 : 1; const p = c.wave ? 0.15 + 0.85 * clamp(2 * o.sheet - 1, 0, 1) : o.sheet /* on a wave the wave drives him and the wing hangs open: a thumb that only rests in the middle pulls nothing, only one pushed past it does */, most = c.wave ? mix(1, EMPTY, held * line(o.assist.B, 0.6, 0.9, 0, 1)) : 1 /* and with full help it stays open: on a steep face any real pull throws him over the rail within a second or two */, slow = c.wave || c.speed === undefined ? 0 : held * line(U, WINGED.lift[0], WINGED.lift[1], 1, 0) /* too slow to fly, a full thumb may pull with all there is, or he never gets up */, cut = sheetFor(p, o.assist.S), low = !c.wave && (c.mode === 'kneel' || c.mode === 'popup') ? mix(1, WINGED.knees, held * line(o.assist.B, 0.6, 0.9, 0, 1)) : 1, to = Math.min(most, low, mix(cut, Math.max(cut, p), slow)); m.sheet = Math.min(to, (m.sheet ?? EMPTY) + PULL_IN * dt); o.sheet = m.sheet; } // thumb right turns right on either tack
  else m.sheet = EMPTY;
  return o;
}
// Which side the wind comes from, read from the pose: the wing pulls away from it. +1 from the right.
export function tackOf(pose, heading, was = 1) { const q = pose.wing?.q; if (!q) return was; const x = 2 * (q[0] * q[1] - q[3] * q[2]), z = 2 * (q[1] * q[2] + q[3] * q[0]), side = -x * Math.sin(heading) + z * Math.cos(heading); return Math.abs(side) < 0.15 ? was : side < 0 ? 1 : -1; }
