// Each scheme turns two thumbs into one intent. A scheme knows nothing of water, boards or pixels:
//   map(b, o, m, c, dt, out)   b = the body thumb, o = the other thumb, each { on, x, y } with x right and y up, -1..1, easing to 0 when lifted
//                              m = this scheme's own memory (an empty object at the start), c = { kind, heading, speed, stance }, out = a neutral intent to fill in
// Same arguments and memory, same intent.
import { clamp, mix, wrap } from './intent.js';
const dead = (x, d) => Math.abs(x) <= d ? 0 : (x - Math.sign(x) * d) / (1 - d);
const slope = (m, k, x, dt) => { const was = m[k] ?? x; m[k] = x; return dt > 0 ? (x - was) / dt : 0; };
const low = (m, k, x, dt, T) => m[k] = (m[k] ?? x) + (x - (m[k] ?? x)) * (1 - Math.exp(-dt / T)); // for arms and shoulders that follow by themselves, never for a thumb
const SHEET0 = 0.15; // the wing when nobody holds it: nearly open
const sheetOf = (o, m, dt) => { m.hold = clamp((m.hold ?? 0) + (o.on ? dt / 0.12 : -dt / 0.25), 0, 1); return mix(SHEET0, 0.5 - 0.5 * o.y, m.hold); };

export const SCHEMES = {
  one: {
    name: 'One thumb', idea: 'Point your weight', kinds: ['surf', 'surffoil'], thumbs: 1,
    teach: { surf: ['Slide left or right: he turns that way', 'Slide up to crouch, down to stand tall', 'Turn left, then right, without a stop'], surffoil: ['Slide left or right: he turns that way', 'Slide up to fly {U}, down for {D}', 'Small quick strokes up and down: pump'] },
    learn: { surf: ['lean', 'fore', 'turns'], surffoil: ['lean', 'height', 'stroke'] }, pads: ['Lean', ''],
    map(b, o, m, c, dt, out) {
      const s = slope(m, 'x', b.x, dt); out.roll = b.x; out.fore = b.y; out.crouch = c.kind === 'surf' ? 0.4 + 0.4 * b.y : 0.45 + 0.6 * b.y; out.twist = 0.6 * b.x + 0.15 * low(m, 's', clamp(s, -4, 4), dt, 0.06);
    } },
  three: {
    name: 'Body and power', idea: 'One thumb rides, one pulls the wing in', kinds: ['wing'], thumbs: 2, axes: [2, 1],
    teach: { wing: ['{O} thumb {P}: power. Let go: none', '{B} thumb: left/right turns, up flies {U}', 'Keep the {o} thumb {P} to fly'] },
    learn: { wing: ['power', 'lean', 'pull'] }, pads: ['Turn: left, right', 'Power: {P}'], power: true,
    map(b, o, m, c, dt, out) {
      out.roll = b.x; out.fore = b.y; out.sheet = sheetOf(o, m, dt); out.crouch = 0.35 - 0.35 * o.y; out.twist = 0.5 * b.x; // pulling in also braces him low, so one stroke pumps wing and legs together
    } },
  feet: {
    name: 'Two feet', idea: 'Experimental: each thumb is a foot on the board', kinds: ['surf', 'surffoil', 'wing'], thumbs: 2, axes: [2, 2], arms: true,
    teach: { surf: ['Both thumbs sideways: lean and turn', '{B} up and {o} down: weight forward', 'Slide them opposite ways sideways: twist'], surffoil: ['Both thumbs sideways: lean and turn', '{B} up and {o} down: fly {U}. Reverse: {D}', 'Quick strokes with both together: pump'], wing: ['Slide both thumbs {P} for power, {Q} to lose it', 'Both sideways: lean and turn', '{B} up and {o} down: fly {U}. Reverse: {D}'] },
    learn: { surf: ['lean', 'fore', 'twist'], surffoil: ['lean', 'height', 'stroke'], wing: ['power', 'lean', 'height'] }, pads: ['Front foot', 'Back foot'], power: 'both',
    map(f, k, m, c, dt, out) {
      out.roll = clamp((f.x + k.x) / 2 * 1.15); out.fore = clamp((f.y - k.y) / 2 * 1.3); const turn = dead((f.x - k.x) / 2, 0.15), both = (f.y + k.y) / 2; // up on the pad is weight on that foot
      out.crouch = 0.35 - 0.5 * both; out.twist = clamp(turn + 0.3 * out.roll);
      if (c.kind === 'wing') { const any = { on: f.on || k.on, y: both }; out.sheet = sheetOf(any, m, dt); out.wingYaw = turn; out.twist = 0.5 * out.roll; }
    } },
  hips: {
    name: 'Hips and shoulders', idea: 'Experimental: one thumb below the waist, one above', kinds: ['surf', 'surffoil'], thumbs: 2, axes: [2, 2], arms: true,
    teach: { surf: ['{B} thumb: sideways to lean and turn', '{O} thumb: sideways to twist the shoulders', '{O} thumb: down to crouch, up to stand tall'], surffoil: ['{B} thumb: sideways to turn, up to fly {U}', '{O} thumb: sideways to twist the shoulders', 'Quick strokes with the {o} thumb: pump'] },
    learn: { surf: ['lean', 'twist', 'crouch'], surffoil: ['lean', 'twist', 'stroke'] }, pads: ['Hips', 'Shoulders'],
    map(b, o, m, c, dt, out) {
      m.arm = clamp((m.arm ?? 0) + (o.on ? dt / 0.15 : -dt / 0.4), 0, 1); out.roll = b.x; out.fore = b.y; out.twist = mix(0.6 * b.x, o.x, m.arm); out.crouch = 0.35 - 0.6 * o.y;
    } },
  bar: {
    name: 'The bar', idea: 'Experimental: your thumbs hold one bar: move it, turn it, squeeze it', kinds: ['surf', 'surffoil', 'wing'], thumbs: 2, axes: [2, 2], arms: true,
    teach: { surf: ['Both thumbs sideways: lean and turn', 'One up, one down: twist the shoulders', 'Thumbs together to crouch, apart to rise'], surffoil: ['Both thumbs sideways: turn. Both up: fly {U}', 'One up, one down: twist the shoulders', 'Quickly squeeze together and spread: pump'], wing: ['Squeeze your thumbs together for power', 'Both thumbs sideways: turn. Both up: fly {U}', 'One up, one down: tilt the wing'] },
    learn: { surf: ['lean', 'twist', 'crouch'], surffoil: ['lean', 'twist', 'stroke'], wing: ['power', 'lean', 'tilt'] }, pads: ['Bar', 'Bar'], fixed: true,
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
    teach: { surf: ['{O} thumb sideways: look there, and the board goes there', '{B} thumb: up is weight forward, down is back', '{O} thumb: down to crouch, up to stand tall'], surffoil: ['{O} thumb sideways: look there, and the board goes there', '{B} thumb: up to fly {U}, down to fly {D}', 'Quick strokes with the {o} thumb: pump'] },
    learn: { surf: ['look', 'fore', 'crouch'], surffoil: ['look', 'height', 'stroke'] }, pads: ['Body', 'Look'],
    map(b, o, m, c, dt, out) {
      out.roll = 0.6 * b.x; out.fore = b.y; out.crouch = 0.35 - 0.5 * o.y;
      // The target is a compass direction fixed when the thumb lands, so he straightens up by himself. Held at the rim it keeps creeping round.
      if (o.on && !m.held) m.base = c.heading; m.held = o.on;
      if (o.on) { const rim = dead(o.x, 0.9); m.base = wrap(m.base + rim * 1.2 * dt); out.look = wrap(m.base + o.x * 75 * Math.PI / 180); out.twist = clamp(wrap(out.look - c.heading) / 0.9); }
      else { out.look = null; out.twist = 0.5 * out.roll; }
    } },
  handle: {
    name: 'Body and wing', idea: 'Experimental: one thumb is your body, one is your hands', kinds: ['wing'], thumbs: 2, axes: [2, 2],
    teach: { wing: ['{O} thumb: slide {P} for power, {Q} or let go to lose it', '{B} thumb: sideways to turn, up to fly {U}', '{O} thumb: sideways to swing the wing'] },
    learn: { wing: ['power', 'lean', 'yaw'] }, pads: ['Body', 'Power: {P}'], power: true,
    map(b, o, m, c, dt, out) { out.roll = b.x; out.fore = b.y; out.sheet = sheetOf(o, m, dt); out.wingYaw = dead(o.x, 0.1); out.crouch = 0.35 - 0.35 * o.y; out.twist = 0.5 * b.x; } },
  pull: {
    name: 'Point the pull', idea: 'Experimental: point where the wing should pull; how far is how hard', kinds: ['wing'], thumbs: 2, axes: [2, 2],
    teach: { wing: ['{O} thumb: up is pull ahead, further is harder', '{O} thumb: slant it to a side to be pulled there', '{B} thumb: sideways to turn, up to fly {U}'] },
    learn: { wing: ['pull', 'yaw', 'lean'] }, pads: ['Body', 'Pull: up'],
    map(b, o, m, c, dt, out) {
      out.roll = b.x; out.fore = b.y; const much = clamp(Math.hypot(o.x, o.y), 0, 1), up = Math.max(o.y, 0);
      out.sheet = SHEET0 + (1 - SHEET0) * much * (o.y < 0 ? 1 - Math.min(1, -o.y / Math.max(much, 1e-6)) : 1); // pulling back spills it: a wing cannot push
      out.wingYaw = much > 0.02 ? clamp(Math.atan2(o.x, Math.max(up, 1e-6)) / (Math.PI / 2)) * Math.min(1, much * 2) : 0; out.crouch = 0.35 + 0.6 * (out.sheet - 0.5); out.twist = 0.5 * b.x;
    } },
  catch: {
    name: 'Catch the fall', idea: 'Experimental: he never stands by himself: push him back every time', kinds: ['surf', 'surffoil', 'wing'], thumbs: 2, axes: [2, 2], arms: true,
    teach: { surf: ['{B} thumb: he falls right, you push left. Small and early', 'Save him three times', '{O} thumb: flick sideways to throw the hips'], surffoil: ['{B} thumb: he falls right, you push left. Small and early', 'Save him three times', 'Quick strokes with the {o} thumb: pump'], wing: ['{O} thumb: slide {P} for power', '{B} thumb: he falls right, you push left. Small and early', 'Save him three times'] },
    learn: { surf: ['lean', 'saves', 'hip'], surffoil: ['lean', 'saves', 'stroke'], wing: ['power', 'lean', 'saves'] }, pads: ['Push', 'Arms'], power: true,
    // This scheme is the balance: it keeps the reflex gain under 1 whatever the preset (0.8, 0.7, 0.6, 0.4).
    assist: a => ({ G: a.G >= 1 ? 0.25 : a.G >= 0.625 ? 0.1875 : a.G >= 0.125 ? 0.125 : 0, B: 0, H: 0.6 * a.H, S: a.S }),
    tuned: a => ({ G: 0.3 * a.G, B: 0.8 * a.B, H: 0.6 * a.H, S: a.S }), // the same on the ride of src/ride/: at Learn he falls after some seconds, not at once
    map(b, o, m, c, dt, out) {
      out.roll = b.x; out.fore = b.y; const v = low(m, 'v', slope(m, 'x', o.on ? o.x : 0, dt), dt, 0.02);
      m.hip = Math.abs(v) > 7 && o.on ? Math.sign(v) : (m.hip ?? 0) * Math.exp(-dt / 0.08); out.hip = clamp(m.hip);
      out.crouch = 0.35 - 0.5 * o.y;
      if (c.kind === 'wing') { out.sheet = sheetOf(o, m, dt); out.wingYaw = dead(o.x, 0.1); out.crouch = 0.35 - 0.35 * o.y; out.twist = 0.5 * b.x; } else out.twist = 0.7 * o.x + 0.3 * b.x;
    } }
};
export const schemesFor = kind => Object.keys(SCHEMES).filter(k => SCHEMES[k].kinds.includes(kind));
