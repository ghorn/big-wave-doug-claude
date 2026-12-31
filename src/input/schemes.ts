// Each scheme turns two thumbs into one intent. A scheme knows nothing of water, boards or pixels:
//   map(b, o, m, c, dt, out)   b = the body thumb, o = the other thumb, each { on, x, y } with x right and y up, -1..1, easing to 0 when lifted
//                              m = this scheme's own memory (an empty object at the start), c = { kind, heading, speed, stance }, out = a neutral intent to fill in
// Same arguments and memory, same intent.
import { clamp, mix, wrap, type Kind, type Help, type Intent } from './intent.js'; import { plain } from './touch.js';
import type { End } from './touch.js';
export interface Wave { dir: number; speed: number; open: number }
// What a scheme and the help may know of the ride: see the top of index.ts
export interface About { kind: Kind; heading: number; speed: number; stance: number; tack?: number; mode?: string; wave?: Wave | null; down?: number; water?: number; carries?: number; flagged?: boolean; behind?: boolean; steers?: boolean; learn?: number; asks?: import('../ride/laws.js').Way; waits?: boolean; apart?: boolean }
// All that any scheme remembers. Each uses a few of them.
export interface Memory { hold?: number; x?: number; y?: number; s?: number; v?: number; arm?: number; two?: number; solo?: number; base?: number; hip?: number; held?: boolean; kept?: number; slid?: number; at?: number[] | null }
type Moved = 'x' | 'y' | 's' | 'v';
// What stands on a pad. sub: small words beside a word
export interface Pad { name: string; left: string; right: string; up: string; down: string; sub?: Record<string, string>; moves?: boolean }
export interface Switches { swap?: boolean; rise?: boolean; gas?: boolean; moves?: boolean; tack?: number }
type Boards<T> = Partial<Record<Kind, T>>;
// fixed: no main hand. arms: the twist is an axis of its own. power: the second thumb, or both, pulls the wing. assist, tuned: what the scheme makes of the dials, with the stand-in and on the ride of src/ride/
export interface Scheme { name: string; idea: string; kinds: Kind[]; thumbs: 1 | 2; axes?: number[]; arms?: boolean; fixed?: boolean; power?: boolean | 'both'; moves?: Record<number, string>; teach: Boards<string[]>; learn: Boards<string[]>; ends: Boards<Pad[]>; assist?: (a: Help) => Help; tuned?: (a: Help) => Help; skill?: (a: Help) => number; map(b: End, o: End, m: Memory, c: About, dt: number, out: Intent): void }
const dead = (x: number, d: number) => Math.abs(x) <= d ? 0 : (x - Math.sign(x) * d) / (1 - d);
const slope = (m: Memory, k: Moved, x: number, dt: number) => { const was = m[k] ?? x; m[k] = x; return dt > 0 ? (x - was) / dt : 0; };
const low = (m: Memory, k: Moved, x: number, dt: number, T: number) => m[k] = (m[k] ?? x) + (x - (m[k] ?? x)) * (1 - Math.exp(-dt / T)); // for arms and shoulders that follow by themselves, never for a thumb
const SHEET0 = 0.15; // the wing when nobody holds it: nearly open
// The pull of a thumb that also slides to the side. A pad is round: all the way at the side there is no room left to pull, and who pushes the wing forward for a gybe lost the pull without meaning to, and came off the foil. So what he loses by sliding out is given back while the thumb is at the side, until he lifts it, brings it back from the side, or moves it past the middle toward Ease.
// Only what sliding took: a thumb that goes up and down at the side is a stroke and counts whole, or he could not pump there. from, to: how far to the side, of the way to the rim, for none and all of it; off: how far toward Ease ends it; slow: s in which it is forgotten near the middle, longer than a thumb takes to slide across; out: how much of the way must go outward to be a slide; on the rim it is less, as the rim itself bends up there [A]
export const KEPT = { from: 0.5, to: 0.8, off: 0.2, slow: 0.4, out: 0.5 }; const ease1 = (u: number) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
export const kept = (o: End, m: Memory, dt: number) => { if (!o.on) { m.slid = 0; m.at = null; return o.y; } const K = KEPT, x = Math.abs(plain(o.x)), y = -plain(o.y), pull = Math.max(0, -o.y), at = m.at, side = ease1((x - K.from) / (K.to - K.from)), off = 1 - ease1(-y / K.off); let g = m.slid || 0;
  if (at && pull < at[2]) { const need = K.out * Math.min(1, Math.max(0, at[1]) / Math.max(x, 0.2)) * (at[1] - y); g += (at[2] - pull) * ease1((x - at[0]) / Math.max(1e-6, need)); }
  m.at = [x, y, pull]; m.slid = g = Math.min(g * Math.exp(-dt * (1 - side) / K.slow) * (off < 1 ? Math.exp(-dt * (1 - off) / 0.05) : 1), 1 - pull); return o.y - g * side * off; };
const sheetOf = (o: { on: boolean; y: number }, m: Memory, dt: number) => { m.hold = clamp((m.hold ?? 0) + (o.on ? dt / 0.12 : -dt / 0.25), 0, 1); return mix(SHEET0, 0.5 - 0.5 * o.y, m.hold); };

// What the pads say. ends: for each board, for each thumb, body thumb first: the name of the pad (or ''), then what he does with the thumb left, right, up and down, as map() reads it, before the thumb-up switches turn it over; '' where an axis does nothing.
const H = ['Lower', 'Higher'], N = ['Nose down', 'Nose up'], F = ['Nose', 'Tail'], C = ['Stand', 'Crouch'], W = ['Forward', 'Back'], P = ['Ease', 'Pull'], K = ['Weight forward', 'Weight back'], pad = (name: string, [up, down]: string[], [left, right]: string[] = ['Left', 'Right']) => ({ name, left, right, up, down }), foot = (name: string, press: string, lighten: string) => ({ ...pad(name, ['Press', 'Lighten']), sub: { Press: press, Lighten: lighten } }), /* what the foot does, and small beside it what comes of it */ only = (name: string, y: string[]) => pad(name, y, ['', '']); export const LESS = new Set([...C, ...F, ...W, ...K, 'Lift']); // the up and down words of less weight, drawn smaller
// Which pads the switches turn round: with rise a thumb up flies higher, with gas a thumb up is power. One place for the controls and for the words, so that they cannot disagree. first, second: the whole pad's up and down; height: only its height, not what else it does.
export const flies = (kind: Kind) => kind === 'surffoil' || kind === 'wing'; // the boards with a foil. 'lie' is no board but a way to ride one: lying down all the time, on a boogie board, a lounger or without any
export function turned(S: Scheme, kind: Kind, { rise = false, gas = true }: Switches = {}) { const foil = flies(kind), g = gas && kind === 'wing' && S.power, whole = rise && foil && S.thumbs === 1; return { first: whole || g === 'both', second: !!g, height: (rise && foil && !whole) !== (g === 'both') }; }

export const SCHEMES: Record<string, Scheme> = {
  one: {
    name: 'One thumb', idea: 'Point your weight', kinds: ['surf', 'surffoil', 'lie'], thumbs: 1,
    teach: { surf: ['Slide left or right: he turns that way', 'Up: weight forward. Down: weight back'], surffoil: ['Slide left or right: he turns that way', 'Thumb {N}: he flies higher. Other way: lower', 'Quick strokes up and down: pump'], lie: ['Slide left or right: he turns that way', 'Slide down to brake with the legs'] },
    learn: { lie: ['lean', 'brake'], surf: ['lean', 'fore'], surffoil: ['lean', 'height', 'stroke'] }, ends: { lie: [pad('Body', ['Nose', 'Brake'])], surf: [pad('', K)], surffoil: [pad('Board', N)] },
    map(b, o, m, c, dt, out) {
      if (c.kind === 'lie') { const down = Math.max(0, -b.y); out.roll = b.x; out.fore = b.y > 0 ? b.y : -0.4 * down; out.crouch = 0.35 + 0.65 * down; out.twist = 0.5 * b.x * (1 - down); return; } // braking: both legs down and his weight back. The inner leg helps him turn
      const s = slope(m, 'x', b.x, dt); out.roll = b.x; out.fore = b.y; out.crouch = c.kind === 'surf' ? 0.4 - 0.4 * (b.y - low(m, 'y', b.y, dt, 0.5)) /* a held thumb is weight alone, his legs find their own height; a quick stroke still stretches and folds them, that is pumping */ : 0.45 + 0.6 * b.y; out.twist = 0.6 * b.x + 0.15 * low(m, 's', clamp(s, -4, 4), dt, 0.06);
    } },
  legs: {
    name: 'Body and legs', idea: 'One thumb leans, the other has the legs', kinds: ['lie'], thumbs: 2, axes: [2, 2], arms: true,
    teach: { lie: ['{B} thumb: sideways to lean and turn', '{O} thumb: down to brake with both legs', '{O} thumb: sideways to drag one leg'] },
    learn: { lie: ['lean', 'brake', 'drag'] }, ends: { lie: [pad('Body', F), pad('Legs', ['Lift', 'Brake'])] },
    map(b, o, m, c, dt, out) { out.roll = b.x; out.fore = b.y; out.crouch = o.y < 0 ? 0.35 - 0.65 * o.y : 0.35 - 0.35 * o.y; out.twist = o.x; } },
  three: {
    name: 'Body and power', idea: 'One thumb rides, one holds the wing', kinds: ['wing'], thumbs: 2, axes: [2, 2],
    teach: { wing: ['Keep the {o} thumb {P}: the wing pulls', 'Keep it {P}, slide it sideways: he turns', '{B} thumb: sideways leans, {N}: nose up'] }, // each says that the pull goes on: who lets go for the next line is down after 11 s
    learn: { wing: ['pull', 'yaw', 'lean'] }, ends: { wing: [pad('Board', N), { ...pad('Wing', P), moves: true }] }, power: true, moves: { 1: 'Keep it {P}, back turns him upwind' }, /* where the thumb moves the wing itself (Controls.moves): what the second line says then */
    map(b, o, m, c, dt, out) {
      const y = m.y = kept(o, m, dt); out.roll = b.x; out.fore = b.y; out.sheet = sheetOf({ on: o.on, y }, m, dt); out.wingYaw = dead(o.x, 0.1); out.crouch = 0.35 - 0.35 * y; out.twist = 0.5 * b.x; // pulling in also braces him low, so one stroke pumps wing and legs together
    } },
  feet: {
    name: 'Two feet', idea: 'Experimental: each thumb is a foot on the board', kinds: ['surf', 'surffoil', 'wing'], thumbs: 2, axes: [2, 2], arms: true,
    teach: { surf: ['Both thumbs sideways: lean and turn', '{B} up and {o} down: weight forward', 'Slide them opposite ways sideways: twist'], surffoil: ['Both thumbs sideways: lean and turn', '{B} up and {o} down: fly {U}. Reverse: {D}', 'Quick strokes with both together: pump'], wing: ['Slide both thumbs {P} for power, {Q} to lose it', 'Both sideways: lean and turn', '{B} up and {o} down: fly {U}. Reverse: {D}'] },
    learn: { surf: ['lean', 'fore', 'twist'], surffoil: ['lean', 'height', 'stroke'], wing: ['power', 'lean', 'height'] }, ends: { surf: [pad('Front foot', ['Push', 'Ease']), pad('Back foot', ['Dig', 'Ease'])], surffoil: [foot('Front foot', 'nose down', 'nose up'), foot('Back foot', 'nose up', 'nose down')], wing: [pad('Front foot', P), pad('Back foot', P)] }, power: 'both',
    map(f, k, m, c, dt, out) {
      out.roll = clamp((f.x + k.x) / 2 * 1.15); out.fore = clamp((f.y - k.y) / 2 * 1.3); const turn = dead((f.x - k.x) / 2, 0.15), both = (f.y + k.y) / 2; // up on the pad is weight on that foot
      out.crouch = 0.35 - 0.5 * both; out.twist = clamp(turn + 0.3 * out.roll);
      if (c.kind === 'wing') { const any = { on: f.on || k.on, y: both }; out.sheet = sheetOf(any, m, dt); out.wingYaw = turn; out.twist = 0.5 * out.roll; }
    } },
  hips: {
    name: 'Hips and shoulders', idea: 'Experimental: one thumb below the waist, one above', kinds: ['surf', 'surffoil'], thumbs: 2, axes: [2, 2], arms: true,
    teach: { surf: ['{B} thumb: sideways to lean and turn', '{O} thumb: sideways to twist the shoulders', '{O} thumb: down to crouch, up to stand'], surffoil: ['{B} thumb: sideways to turn, up to fly {U}', '{O} thumb: sideways to twist the shoulders', 'Quick strokes with the {o} thumb: pump'] },
    learn: { surf: ['lean', 'twist', 'crouch'], surffoil: ['lean', 'twist', 'stroke'] }, ends: { surf: [pad('Hips', F), pad('Shoulders', C)], surffoil: [pad('Hips', H), pad('Shoulders', C)] },
    map(b, o, m, c, dt, out) {
      m.arm = clamp((m.arm ?? 0) + (o.on ? dt / 0.15 : -dt / 0.4), 0, 1); out.roll = b.x; out.fore = b.y; out.twist = mix(0.6 * b.x, o.x, m.arm); out.crouch = 0.35 - 0.6 * o.y;
    } },
  bar: {
    name: 'The bar', idea: 'Experimental: your thumbs hold one bar: move it, turn it, squeeze it', kinds: ['surf', 'surffoil', 'wing'], thumbs: 2, axes: [2, 2], arms: true,
    teach: { surf: ['Both thumbs sideways: lean and turn', 'One up, one down: twist the shoulders', 'Thumbs together to crouch, apart to rise'], surffoil: ['Both thumbs sideways: turn. Both down: fly {D}', 'One up, one down: twist the shoulders', 'Quickly squeeze together and spread: pump'], wing: ['Squeeze your thumbs together for power', 'Both thumbs sideways: turn. Both down: fly {D}', 'One up, one down: tilt the wing'] },
    learn: { surf: ['lean', 'twist', 'crouch'], surffoil: ['lean', 'twist', 'stroke'], wing: ['power', 'lean', 'tilt'] }, ends: { surf: [pad('Squeeze: crouch', F), pad('Squeeze: crouch', F)], surffoil: [pad('Squeeze: crouch', H), pad('Squeeze: crouch', H)], wing: [pad('Squeeze: pull', H), pad('Squeeze: pull', H)] }, fixed: true,
    // Here l and r are the left and right ends whatever the hands setting: a bar has no main hand.
    map(l, r, m, c, dt, out) {
      m.two = clamp((m.two ?? 0) + (l.on && r.on ? dt / 0.12 : -dt / 0.15), 0, 1); const one = l.on !== r.on; m.solo = clamp((m.solo ?? 0) + (one ? dt / 0.15 : -dt / 0.15), 0, 1);
      const share = mix(0.5, 1, m.solo); out.roll = clamp((l.x + r.x) * share); out.fore = clamp((l.y + r.y) * share); // one thumb alone still moves the body in full
      const turn = clamp((l.y - r.y) / 2 * 1.3) * m.two, squeeze = clamp((l.x - r.x) / 2 * 1.4) * m.two; // left end up turns to the right
      out.crouch = 0.35 + 0.5 * squeeze; out.twist = turn;
      if (c.kind === 'wing') { out.sheet = mix(SHEET0, 0.5 + 0.5 * squeeze, m.two); out.wingTilt = turn; out.twist = 0.5 * out.roll; }
    } },
  look: {
    name: 'Look and lean', idea: 'Experimental: pick where to go; the body works out how', kinds: ['surf', 'surffoil'], thumbs: 2, axes: [2, 2],
    teach: { surf: ['{O} thumb sideways: look there, and the board goes there', '{B} thumb: up is weight forward, down is back', '{O} thumb: down to crouch, up to stand'], surffoil: ['{O} thumb sideways: look there, and the board goes there', '{B} thumb: up to fly {U}, down to fly {D}', 'Quick strokes with the {o} thumb: pump'] },
    learn: { surf: ['look', 'fore', 'crouch'], surffoil: ['look', 'height', 'stroke'] }, ends: { surf: [pad('Body', F), pad('Look', C)], surffoil: [pad('Body', H), pad('Look', C)] },
    map(b, o, m, c, dt, out) {
      out.roll = 0.6 * b.x; out.fore = b.y; out.crouch = 0.35 - 0.5 * o.y;
      // The target is a compass direction fixed when the thumb lands, so he straightens up by himself. Held at the rim it keeps creeping round.
      if (o.on && !m.held) m.base = c.heading; m.held = o.on;
      if (o.on) { const rim = dead(o.x, 0.9); m.base = wrap(m.base! + rim * 1.2 * dt); out.look = wrap(m.base + o.x * 75 * Math.PI / 180); out.twist = clamp(wrap(out.look - c.heading) / 0.9); }
      else { out.look = null; out.twist = 0.5 * out.roll; }
    } },
  handle: {
    name: 'Body and wing', idea: 'Experimental: one thumb is your body, one is your hands', kinds: ['wing'], thumbs: 2, axes: [2, 2],
    teach: { wing: ['{O} thumb: slide {P} for power, {Q} or let go to lose it', '{B} thumb: sideways to turn, up to fly {U}', '{O} thumb: sideways to swing the wing'] },
    learn: { wing: ['power', 'lean', 'yaw'] }, ends: { wing: [pad('Body', H), pad('Wing', P)] }, power: true,
    map(b, o, m, c, dt, out) { out.roll = b.x; out.fore = b.y; out.sheet = sheetOf(o, m, dt); out.wingYaw = dead(o.x, 0.1); out.crouch = 0.35 - 0.35 * o.y; out.twist = 0.5 * b.x; } },
  pull: {
    name: 'Point the pull', idea: 'Experimental: point where the wing should pull; how far is how hard', kinds: ['wing'], thumbs: 2, axes: [2, 2],
    teach: { wing: ['{O} thumb: up is pull ahead, further is harder', '{O} thumb: slant it to a side to be pulled there', '{B} thumb: sideways to turn, up to fly {U}'] },
    learn: { wing: ['pull', 'yaw', 'lean'] }, ends: { wing: [pad('Body', H), pad('Wing', ['Pull', 'Ease'])] },
    map(b, o, m, c, dt, out) {
      out.roll = b.x; out.fore = b.y; const much = clamp(Math.hypot(o.x, o.y), 0, 1), up = Math.max(o.y, 0);
      out.sheet = SHEET0 + (1 - SHEET0) * much * (o.y < 0 ? 1 - Math.min(1, -o.y / Math.max(much, 1e-6)) : 1); // pulling back spills it: a wing cannot push
      out.wingYaw = much > 0.02 ? clamp(Math.atan2(o.x, Math.max(up, 1e-6)) / (Math.PI / 2)) * Math.min(1, much * 2) : 0; out.crouch = 0.35 + 0.6 * (out.sheet - 0.5); out.twist = 0.5 * b.x;
    } },
  catch: {
    name: 'Catch the fall', idea: 'Experimental: he never stands by himself: push him back every time', kinds: ['surf', 'surffoil'], /* not the wing: nobody could ride that, however it was set */ thumbs: 2, axes: [2, 2], arms: true,
    teach: { surf: ['{B} thumb: he falls right, you push left. Small and early', 'Save him three times', '{O} thumb: flick sideways to throw the hips'], surffoil: ['{B} thumb: he falls right, you push left. Small and early', 'Save him three times', 'Quick strokes with the {o} thumb: pump'], wing: ['{O} thumb: slide {P} for power', '{B} thumb: he falls right, you push left. Small and early', 'Save him three times'] },
    learn: { surf: ['lean', 'saves', 'hip'], surffoil: ['lean', 'saves', 'stroke'], wing: ['power', 'lean', 'saves'] }, ends: { surf: [pad('Push', F), pad('Arms', C)], surffoil: [pad('Push', H), pad('Arms', C)] }, power: true,
    // This scheme is the balance: it keeps the reflex gain under 1 whatever the preset (0.8, 0.7, 0.6, 0.4).
    assist: a => ({ G: a.G >= 1 ? 0.25 : a.G >= 0.625 ? 0.1875 : a.G >= 0.125 ? 0.125 : 0, B: 0, H: 0.6 * a.H, S: a.S }),
    tuned: a => ({ G: 0.3 * a.G, B: 0.8 * a.B, H: 0.6 * a.H, S: a.S }), // the same on the ride of src/ride/: at Learn he falls after some seconds, not at once
    skill: a => 0.2 + 0.8 * a.G, // there the reflexes are whole in every other scheme: here he uses so much of them
    map(b, o, m, c, dt, out) {
      out.roll = b.x; out.fore = b.y; const v = low(m, 'v', slope(m, 'x', o.on ? o.x : 0, dt), dt, 0.02);
      m.hip = Math.abs(v) > 7 && o.on ? Math.sign(v) : (m.hip ?? 0) * Math.exp(-dt / 0.08); out.hip = clamp(m.hip);
      out.crouch = 0.35 - 0.5 * o.y;
      if (c.kind === 'wing') { out.sheet = sheetOf(o, m, dt); out.wingYaw = dead(o.x, 0.1); out.crouch = 0.35 - 0.35 * o.y; out.twist = 0.5 * b.x; } else out.twist = 0.7 * o.x + 0.3 * b.x;
    } }
};
export const schemesFor = (kind: Kind) => Object.keys(SCHEMES).filter(k => SCHEMES[k].kinds.includes(kind));
