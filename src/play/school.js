// Very short lessons: a few seconds of a ride again and again, one line of words, and how the game knows that he did it. No page in here and nothing that touches the ride: it only reads (tests/play/school.test.mjs).
//   LESSONS                              each { key, group, kind, name, gist, scene, secs, times, steps, edge }. edge: what is different while the thumb is set to Edge; see asked(). gist: in a few words what he learns, under the name on the sheet. scene: the key of its start in school.data.js. pictures: big arrows do, nothing has to be read. secs: how long a try is. times: so many tries in which it worked, and it is learned: once can be luck
//                                        steps, in order, each { say(w), plain(w), late(m), arrow, low, done(m, s, dt) }: the line; a simpler one after MISSES tries in vain; one for as long as he does it wrong, or ''; which way an arrow points, +1 the open side, and low: down as well; and whether he has done it. m: its own memory, new in each try
//   const c = new Class(lesson, words)   words: { side(s), keys }: the name of a side as it stands on the pad, s = +1 for his right; keys: true where he plays on a keyboard and sees no pad. {o}, {O} and {P} are left for the page to fill in, as in the lines of schemes.js
//   c.begin(dir)                         a try begins. dir: the open side, +1 his right, 0 on open water
//   c.step(dt, s) -> '', 'step' or 'done'      each frame of the ride. s: { asked: { roll, fore, sheet, wingYaw }, what the thumbs ask before any help; heading: rad, + to his right; speed: m/s; up: how high on the face, 0 trough, 1 crest, NaN where there is none; tack: +1 with the wind from his right, -1 from his left; height: m the board flies above the water; past: s he has stood behind the crest, on his feet; flagged: the wing hangs behind him; inside: the lip is over his head; off: rad his course is beside straight downwind, to which side; stance: 1 with his left foot forward, -1 with the right; swaps: the thumbs are about to change over }. 'done': this try worked; what comes after it in the same try counts no more
//   c.end()                              the try is over, by a fall or by the clock
//   c.line, c.arrow, c.low, c.part       what to say now; -1, 0 or 1, the side it points to; whether it points down as well; how much of the lesson is done, 0 to 1
//   c.learned
export const FEW = { some: 0.03, below: 0.3, for: 4, tap: 0.3, off: 1.5 }; // off: s without a thumb until it starts anew: who reads the line lifts it for a moment. // tap: a tap that turned him too little and asked for less than this has to go further out, any other to last longer. The rest: a thumb that asks for this little to the right side, for so many s: a third of the pad out asks for 0.19, half of it for 0.33
export const MISSES = 3, THUMB = { on: 0.15, touch: 0.05 /* for a tap: whether it was enough is seen by his turning */, long: 3, turn: 3.5 * Math.PI / 180, look: 1.5, rest: 1 }; // tries; share of its way from which on a thumb is no longer at rest, as in hints.js; s: a thumb held longer has not let go. rad he must come round, within so many s from the touch on; and s he rides on with the thumb at rest
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// A tap to the side s and a thumb that then rests: he turns a little and goes on
export function tapped(m, x, heading, s, dt) {
  const on = Math.abs(x) > THUMB.touch, right = x * s > THUMB.touch; if (on && !m.was) { m.at = right ? 0 : NaN; m.from = heading; m.held = m.came = m.rest = m.top = 0; } m.was = on; if (!(m.at >= 0)) return false; m.at += dt;
  if (on) { m.held += dt; m.rest = 0; m.top = Math.max(m.top, x * s); if (!right || m.held > THUMB.long) m.at = NaN; } else m.rest += dt; if (m.at < THUMB.look) m.came = Math.max(m.came, wrap(heading - m.from) * s);
  if (!on && m.rest >= THUMB.rest) m.few = m.top < FEW.tap ? 'Again, and further out' : 'Again, and longer'; // stays while he does it again
  return m.came >= THUMB.turn && m.top > THUMB.on /* he swings a little by himself too */ && m.rest >= THUMB.rest;
}
// The same with a board that runs free (Edge): he climbs while the thumb holds, and lets the board run down by itself. rise: fall: shares of the face he must gain, and then lose; push, rest: s on his side, and s with the thumb off, before it counts; turn: rad his nose must fall away; long: s after which he is told to let go; wait: s for which he is then told that it was right, while the board runs down
export const SWING = { rise: 0.1, fall: 0.03, push: 0.3, rest: 0.5, turn: 20 * Math.PI / 180, long: 1.2, wait: 3 };
export function swung(m, x, heading, up, s, dt) {
  const h = heading * s, on = x * s > THUMB.on, was = m.is; m.is = on; if (!m.push) m.low = Math.min(m.low ?? 1, up >= 0 ? up : 1); if (on) { if (!was) m.held = 0; m.push = (m.push || 0) + dt; m.held += dt; if (up < m.low) m.low = up; } if (!m.push) return false;
  if (up > (m.top ?? 0)) m.top = up; m.most = Math.max(m.most ?? h, h); m.rest = Math.abs(x) > THUMB.on ? 0 : (m.rest || 0) + dt; return m.push >= SWING.push && m.top >= m.low + SWING.rise && up <= m.top - SWING.fall && m.most - h >= SWING.turn && m.rest >= SWING.rest;
}
// Up the face from low on it, and down again: a bottom turn and a top turn joined, as turns.js names them, with softer bars: a first one is small
export const JOIN = { low: 0.3, high: 0.36, down: 0.25, round: 40 * Math.PI / 180, rest: 0.5, push: 0.3 }; // shares of the face: where he comes from, where the turn down may begin, how far down he must come; rad he comes round for it; s he rides on then; s his own thumb must push that way at least: the wave alone turns him too
export function climbed(m, x, up, s, dt) { if (up < JOIN.low) m.low = true; if (x * s > THUMB.on) m.push = (m.push || 0) + dt; return !!m.low && m.push >= JOIN.push && up >= JOIN.high; }
export function dropped(m, x, heading, up, s, dt) { const h = heading * s; m.most = Math.max(m.most ?? h, h); if (x * s < -THUMB.on) m.push = (m.push || 0) + dt; if (m.push >= JOIN.push && up <= JOIN.down && m.most - h >= JOIN.round) m.there = true; if (m.there) m.rest = (m.rest || 0) + dt; return m.rest >= JOIN.rest; }
// Out over the back: the thumb to the open side and a bit down, and still on his feet behind the wave: a moment before the game itself ends the ride for it (OVER in game.js)
// From where the lesson begins the thumb must go as far down as to the side: that took him out in 10 of 10 tries on the page, and a bit down only, as the line once said, in none of 12
export const OUT = { side: 0.3, down: 0.15, push: 0.3, past: 0.2, low: 0.35, wait: 0.8 }; // how far the thumb at least; s in all; s behind the crest; with less than low he mostly rides on along the wave (12 of 20 got out, with more 20 of 20): held so for wait s, the line says it
export function kicked(m, x, y, past, s, dt) { if (x * s > OUT.side && y < -OUT.down) m.push = (m.push || 0) + dt; m.high = x * s > OUT.side && y > -OUT.low ? (m.high || 0) + dt : 0; return m.push >= OUT.push && past >= OUT.past; }
// Into the tube: a push back toward the lip, which costs him speed, and then the lip comes over him. Tried on this wave with thumbs that let go when the line changes: 53 of 54; still, or to the open side, it never does. The wave then takes him: getting out again is not what this one teaches
export const TUBE = { on: 0.3, push: 1.1, in: 0.6 }; // how far; s of it, for he lets go when the line changes, and after 0.25 s he passed a metre or two beside the lip; s inside
// Weight back and forward, on a surf foil: there it is what sets the height. Tried from this start: thumb still 0.41 to 0.45 m, all the way back about 0.60, all the way forward about 0.28. On a surfboard, with full help, the same moves him by no more than 0.2 m/s and 0.1 m, so no lesson asks for it there
export const RISE = { on: 0.3, push: 0.3, high: 0.5, low: 0.36 }; // how far the thumb; s of it; m above the water that count as high and as low
export function weighed(m, fore, height, way, dt) { if (fore * way > RISE.on) m.push = (m.push || 0) + dt; return m.push >= RISE.push && (way < 0 ? height >= RISE.high : height <= RISE.low); }
// Straight down the face and a bottom turn, begun on the slope: half a thumb away from the open side until he points at the beach, then all the way to the other side at once. Who first lets him slide turns on the flat, and there the turn takes his speed and he loses the wave. Tried from its start with thumbs that wait 0.3 to 0.7 s before each new line: 16 of 18, in Edge 18; still, only ever to one side, or 1.6 s late, it never counts
export const DOWN = { push: 0.3, straight: 40 * Math.PI / 180, flat: 0.08, round: 40 * Math.PI / 180, up: 0.2 }; // s of his own thumb; rad off straight in from which on the next line comes: he turns on while it is read. At 15 who took 0.7 to 1.2 s to it was on the flat (13 of 25 thumbs did it in Turn, 14 in Edge; at 40 25 and 21); share of the face below which he is on the flat: a full thumb begun at 0.10 and above rode on for 20 s in 3 of 3, at 0.06 and below in 1 of 6, the others lost the wave after 7 to 10 s; and the turn up: rad along the wave, and how much higher on the face he comes than he was at the bottom
export function pointed(m, x, heading, s, dt) { if (x * s < -THUMB.on) m.push = (m.push || 0) + dt; return m.push >= DOWN.push && heading * s <= DOWN.straight; }
export function begun(m, x, up, s, dt) { const on = x * s > THUMB.on; if (!on) { m.push = 0; m.slope = false; if (up < DOWN.flat) m.flat = true; } else { if (!m.push) m.slope = !m.flat && !(up < DOWN.flat); m.push = (m.push || 0) + dt; } return m.slope && m.push >= DOWN.push; }
export function bottomed(m, x, heading, up, s, dt) { if (x * s > THUMB.on) m.push = (m.push || 0) + dt; if (up < (m.low ?? 9)) m.low = up; return m.push >= DOWN.push && heading * s >= DOWN.round && up >= m.low + DOWN.up; }
// The wing held and let go. sheet: 0 open, 1 pulled in; with no thumb it is nearly open
export const PULL = { on: 0.5, secs: 2.5, off: 0.3, rest: 1.5 }; // from which on it pulls; s on end that he keeps it so: long enough to feel that he flies on; below which it is let go; for so many s, in which he slows down and sinks
const keeps = (m, ok, secs, dt) => (m.t = ok ? (m.t || 0) + dt : 0) >= secs;
// The wing back or forward: he comes round. way: +1 to the wind, -1 away from it. The rider and the gusts wander some degrees by themselves, so his own thumb must have asked for it
export const YAW = { on: 0.3, push: 0.5, round: 12 * Math.PI / 180 }; // from which on the thumb counts; s in all; rad from where he was farthest the other way since it began
export function steered(m, yaw, heading, way, dt) { if (m.last === undefined) m.last = heading, m.h = m.least = 0; m.h += wrap(heading - m.last) * way; m.last = heading; if (yaw * way > YAW.on) m.push = (m.push || 0) + dt; else if (!m.push) m.least = m.h; m.least = Math.min(m.least, m.h); return m.push >= YAW.push && m.h - m.least >= YAW.round; }
// Up on the foil by quick strokes, and then held there by the pull. A wing held full in and enough patience can lift him too, so the thumb must have gone to and fro as well
export const FLY = { up: 0.2, for: 0.5, low: 0.1, hold: 2, stroke: 0.2, turns: 4 }; // m; s it lasts, so that one hop is none; m he must keep while he holds the wing, for so many s; how far back the thumb must come to have turned round, and how often
export function pumped(m, sheet) { if (m.end === undefined) { m.end = sheet; m.way = 1; m.turns = 0; } if ((sheet - m.end) * m.way > 0) m.end = sheet; else if ((m.end - sheet) * m.way >= FLY.stroke) { m.end = sheet; m.way = -m.way; m.turns++; } return m.turns >= FLY.turns; }
// Turning round with the wind behind him: a full push toward downwind, let go, and again (ROUND in src/input/fit.js), and the wing keeps pulling all the way, or he sinks. Then he changes his feet by himself (src/ride/feet.js), and the thumbs change over once both are up
export const ROUND = { near: 0.4, side: 0.45, low: 0.1, flies: 1 }; // rad from straight downwind: so near he is going through; so far past it he is on the other side; m; s he flies on there
export const WAVED = 3; // s he flies on the wave with the wing hanging behind him (deed 'flag', src/input/deed.js)
// A push to the side s for PUSH s in all, however hard and with whatever between: for a small child, who neither reads nor knows how long a tap is
const PUSH = 0.6, push = way => ({ arrow: way, say: w => `Push ${w.side(way * w.dir)}`, plain: w => `Push ${w.side(way * w.dir)}`, done: (m, s, dt) => (m.t = (m.t || 0) + (s.asked.roll * way * s.dir > THUMB.on ? dt : 0)) >= PUSH });
// A long wall (Rincon): up and down twice in one ride, and at the end the wave still breaks behind him
export const LIFT = { rise: 0.1, again: 0.07, push: 0.3, nose: 35 * Math.PI / 180, keeps: 0.5 }; // nose, keeps: rad along the wave, for so many s, after which he has turned up again. up: share of the face he gains, wherever he was, for on a long wall he stays in the middle of it; s of his own thumb
export function lifted(m, x, up, s, dt, rise = LIFT.rise) { if (up < (m.low ?? 1)) m.low = up; if (x * s > THUMB.on) m.push = (m.push || 0) + dt; return m.push >= LIFT.push && up >= m.low + rise; }
// Down for a moment only: who goes on until he is low is caught by the white water. turn: rad his nose falls; push: s of his own thumb
export const TIP = { turn: 12 * Math.PI / 180, push: 0.15, short: 0.7 }; // short: s without a thumb after which too little is called too little. Then up again at once: with "let go" as a line of its own between the two, who needs 0.8 s to each line was too low when he turned up
export function tipped(m, x, heading, s, dt) {
  const h = heading * s, on = x * s < -THUMB.on; m.most = Math.max(m.most ?? h, h); m.fell = m.most - h; m.rest = Math.abs(x) > THUMB.on ? 0 : (m.rest || 0) + dt; if (on) { m.push = (m.push || 0) + dt; } if (m.fell >= TIP.turn) m.short = false; else if (m.push && m.rest >= TIP.short) m.short = true;
  return m.push >= TIP.push && m.fell >= TIP.turn;
}
// ahead: m from where it breaks to him, along the wave; NaN while nothing breaks
export const ROOM = 4; // m he must be ahead at the end: with less the white water had him 2 to 4 s after "Yes!"
export const clear = s => !(s.ahead < ROOM), GONE = { by: 3, for: 0.4 }; // by: m he is behind it, for so many s: from there nobody came back into the lesson
export const gone = (m, s, dt) => (m.gone = s.ahead < -GONE.by ? (m.gone || 0) + dt : 0) >= GONE.for ? 'The white water has him. Sooner' : '';
const again = { arrow: 1, gone, say: w => `Hold ${w.side(w.dir)} again: stay ahead`, plain: w => `Hold ${w.side(w.dir)} again, at once`, done: (m, s, dt) => (lifted(m, s.asked.roll, s.up, s.dir, dt, LIFT.again) || (m.nose = m.push >= LIFT.push && s.heading * s.dir > LIFT.nose ? (m.nose || 0) + dt : 0) >= LIFT.keeps) && clear(s) }; // up again: or he points along the wave and holds it. Down there it takes 2 to 3 s more until the board climbs, and nothing told him why he had to wait
const swing = say => ({ arrow: 1, gone, late: m => m.is && m.held > SWING.long ? 'Let go: he runs down by himself' : m.push >= SWING.push && (m.top >= m.low + SWING.rise || m.held > SWING.long) && m.rest > 0 && m.rest < SWING.wait ? 'Good. Thumb off: he runs down' : '', say, plain: w => `Half a thumb ${w.side(w.dir)}, one second, then off`, done: (m, s, dt) => swung(m, s.asked.roll, s.heading, s.up, s.dir, dt) });
const tap = (way, first) => ({ arrow: way, late: m => m.was && m.held > THUMB.look ? 'Let go: he keeps his line' : m.few || '', say: w => first ? `Hold ${w.side(way * w.dir)}${w.keys ? '' : ' on the pad'}, then let go` : `Now hold ${w.side(way * w.dir)}, then let go`, plain: w => `Hold ${w.side(way * w.dir)} a moment, then lift off`, done: (m, s, dt) => tapped(m, s.asked.roll, s.heading, way * s.dir, dt) });
export const LESSONS = [{ key: 'thumb', group: 'Surfing', kind: 'surf', name: 'A gentle thumb', gist: 'Hold to turn, let go: he keeps his line', scene: 'thumb', secs: 10, times: 2, edge: { scene: 'down' /* a board that runs free: 45 of 48 thumbs do it from there, 33 from the other */ }, steps: [tap(1, true), tap(-1, false)] },
  { key: 'join', group: 'Surfing', kind: 'surf', name: 'Up and down the wave', gist: 'A turn at the bottom, a turn at the top', scene: 'join', secs: 9, times: 2,
    edge: { gist: 'Hold and he climbs, let go: he runs down', scene: 'down' /* of five starts the one from which most thumbs do it: 52 of 60 */, steps: [swing(w => `Hold ${w.side(w.dir)} one second, then let go`)] }, steps: [
    { arrow: 1, say: w => `Hold ${w.side(w.dir)}: up the wave`, plain: w => `Hold ${w.side(w.dir)} until he is high`, done: (m, s, dt) => climbed(m, s.asked.roll, s.up, s.dir, dt) },
    { arrow: -1, say: w => `Now hold ${w.side(-w.dir)}: down again`, plain: w => `Hold ${w.side(-w.dir)} until he is low`, done: (m, s, dt) => dropped(m, s.asked.roll, s.heading, s.up, s.dir, dt) }] },
  { key: 'wall', group: 'Surfing', kind: 'surf', name: 'The long wall', gist: 'Up, down, up: ahead of the white water', scene: 'wall', secs: 15, times: 2,
    edge: { gist: 'Hold, let go, hold: ahead of the white', steps: [swing(w => `Hold ${w.side(w.dir)} one second, then let go`), again] }, steps: [
    { arrow: 1, gone, say: w => `Hold ${w.side(w.dir)}: up the wave`, plain: w => `Hold ${w.side(w.dir)} until he is high`, done: (m, s, dt) => lifted(m, s.asked.roll, s.up, s.dir, dt) },
    { arrow: -1, gone, late: m => m.short ? 'Longer, until his nose comes down' : '', say: w => `Hold ${w.side(-w.dir)} till his nose drops`, plain: w => `Hold ${w.side(-w.dir)} till he points down`, done: (m, s, dt) => tipped(m, s.asked.roll, s.heading, s.dir, dt) },
    again] },
  { key: 'down', group: 'Surfing', kind: 'surf', name: 'Down the face', gist: 'Straight in, and turn before the flat', scene: 'down', secs: 10, times: 2, steps: [
    { arrow: -1, say: w => `Hold ${w.side(-w.dir)}, half way: to the beach`, plain: w => `Half a thumb ${w.side(-w.dir)}, and be ready`, done: (m, s, dt) => pointed(m, s.asked.roll, s.heading, s.dir, dt) },
    { arrow: 1, gone: m => m.flat ? 'Too late: the flat takes his speed' : '' /* nothing counts any more in this try */, say: w => `Hold ${w.side(w.dir)} all the way, before the flat`, plain: w => `At once: ${w.side(w.dir)}, all the way`, done: (m, s, dt) => begun(m, s.asked.roll, s.up, s.dir, dt) },
    { arrow: 1, say: () => 'Keep holding: up the face again', plain: w => `Hold ${w.side(w.dir)} until he comes up again`, done: (m, s, dt) => bottomed(m, s.asked.roll, s.heading, s.up, s.dir, dt) }] },
  { key: 'out', group: 'Surfing', kind: 'surf', name: 'Out over the back', gist: 'End a ride on your feet', scene: 'out', secs: 7, times: 2, steps: [{ arrow: 1, low: true, late: m => m.high >= OUT.wait ? 'Further down as well' : '', say: w => `Hold ${w.side(w.dir)} and down: over the back`, plain: w => w.keys ? `Hold ${w.side(w.dir)} and down till he is out` : `Hold the lower ${w.side(w.dir)} corner of the pad`, done: (m, s, dt) => kicked(m, s.asked.roll, s.asked.fore, s.past, s.dir, dt) }] },
  { key: 'tube', group: 'Surfing', kind: 'surf', name: 'Into the tube', gist: 'Turn back toward the lip, then hold still', scene: 'tube', secs: 8, times: 2, steps: [
    { arrow: -1, say: w => `Hold ${w.side(-w.dir)}, back toward the lip`, plain: w => `Hold ${w.side(-w.dir)} until the line changes`, done: (m, s, dt) => { const x = -s.asked.roll * s.dir; m.t = x > TUBE.on ? (m.t || 0) + x * dt : 0; return m.t >= TUBE.push; } },
    { say: () => 'Now still: let the lip come over him', plain: () => 'Let go, and wait for the lip', done: (m, s, dt) => keeps(m, !!s.inside, TUBE.in, dt) }] },
  { key: 'rise', group: 'Surf foil', kind: 'surffoil', name: 'Higher and lower', gist: 'Weight back lifts him, forward sinks him', scene: 'rise', secs: 7, times: 2, steps: [
    { say: () => 'Hold {N}: weight back, he flies higher', plain: () => 'Thumb all the way {N}, and keep it there', done: (m, s, dt) => weighed(m, s.asked.fore, s.height, -1, dt) },
    { say: () => 'Now {M}: weight forward, he sinks', plain: () => 'Thumb all the way {M}, and keep it there', done: (m, s, dt) => weighed(m, s.asked.fore, s.height, 1, dt) }] },
  { key: 'pull', group: 'Wing', kind: 'wing', name: 'Pull and let go', gist: 'The wing gives the speed', scene: 'pull', secs: 9, times: 2, steps: [
    { say: () => '{O} thumb {P}: the wing pulls', plain: () => '{O} thumb {P}, and keep it there', done: (m, s, dt) => keeps(m, s.asked.sheet >= PULL.on, PULL.secs, dt) },
    { say: () => 'Now let go: he slows and sinks', plain: () => 'Lift the {o} thumb off', done: (m, s, dt) => keeps(m, s.asked.sheet < PULL.off, PULL.rest, dt) }] },
  { key: 'turn', group: 'Wing', kind: 'wing', name: 'Turn with the wing', gist: 'Into the wind and away from it', scene: 'pull', secs: 9, times: 2, steps: [
    { say: () => '{O} thumb {P} and {W}: into the wind', plain: () => '{O} thumb {P} and {W}, and wait', done: (m, s, dt) => steered(m, s.asked.wingYaw, s.heading, s.tack, dt) },
    { say: () => 'Now {P} and {A}: away from it', plain: () => '{O} thumb {P} and {A}, and wait', done: (m, s, dt) => steered(m, s.asked.wingYaw, s.heading, -s.tack, dt) }] },
  { key: 'fly', group: 'Wing', kind: 'wing', name: 'Up on the foil', gist: 'Pump until the board lifts out', scene: 'fly', secs: 15, times: 2, waits: true, steps: [
    { say: () => '{O} thumb up and down, quickly: pump', plain: () => '{O} thumb up, down, up, down, up, down', done: (m, s, dt) => { const did = pumped(m, s.asked.sheet); return keeps(m, s.height >= FLY.up, FLY.for, dt) && did; } },
    { say: () => 'He flies! Now hold it {P}', plain: () => '{O} thumb {P}, and keep it there', done: (m, s, dt) => keeps(m, s.height >= FLY.low && s.asked.sheet >= PULL.on, FLY.hold, dt) }] },
  { key: 'gybe', group: 'Wing', kind: 'wing', name: 'Turn round', gist: 'Through the wind behind him, wing pulling', scene: 'gybe', secs: 15, times: 2, steps: [
    { arrow: -1, say: w => `{B} thumb all the way ${w.side(-w.dir)}, twice`, plain: w => `{B} thumb: full ${w.side(-w.dir)}, off, full ${w.side(-w.dir)}`, done: (m, s) => { m.from ??= Math.sign(s.off); return s.off * m.from < ROUND.near; } },
    { say: () => 'Now only the {o} thumb: keep it {P}', plain: () => 'The {b} thumb off, the {o} one {P}', done: (m, s, dt) => { m.from ??= Math.sign(s.off); /* the side he came from: back up on that one is not round */ return keeps(m, s.height >= ROUND.low && s.tack * s.stance < 0 && s.off * m.from < -ROUND.side, ROUND.flies, dt); } },
    { say: () => 'New feet. Lift both thumbs: they swap', plain: () => 'Both thumbs off: they change sides', done: (m, s) => !s.swaps }] },
  { key: 'flag', group: 'Wing', kind: 'wing', name: 'Let the wave carry you', gist: 'Hang the wing behind you and glide', scene: 'flag', secs: 10, times: 2, steps: [
    { say: () => 'The wave has him. Tap Flag wing', plain: () => 'Tap the button: Flag wing', done: (m, s) => !!s.flagged },
    { say: () => 'The wave alone carries him now', plain: () => 'Thumbs still: he flies on the wave', done: (m, s, dt) => keeps(m, !!s.flagged && s.height >= FLY.low, WAVED, dt) }] },
  { key: 'boogie', group: 'Boogie board', kind: 'surf', name: 'Push the arrow', gist: 'For small children: nothing to read', scene: 'boogie', secs: 6, times: 1, pictures: true, steps: [push(1), push(-1)] }];
// A lesson with waits: true stands still at the begin of every try until a thumb moves, so that he can read first. Up on the foil needs it: with the wing let go the board loses its way, and who began to pump after 1 s got up in 15 s every time (24 of 24), after 2 s 9 of 24, after 3 s none. A thumb still held from the try before is no beginning: it has to move.
export const MOVES = 0.25; // how far, of a full thumb
export class Wait {
  constructor() { this.from = null; this.on = false; }
  begin(on) { this.on = !!on; this.from = null; return this; }
  still(ends) { if (!this.on) return false; const v = [...ends].flatMap(e => e?.on ? [e.x, e.y] : [0, 0]); this.from ||= v; if (v.some((q, i) => Math.abs(q - (this.from[i] || 0)) > MOVES)) this.on = false; return this.on; }
}
// The lesson as it is while the thumb is set to `way`: 'turn' or 'edge'
export const asked = (l, way) => way === 'edge' && l.edge ? { ...l, ...l.edge } : l;
export class Class {
  constructor(lesson, words = { side: s => s > 0 ? 'right' : 'left' }) { this.lesson = lesson; this.words = { ...words }; this.wins = this.misses = this.at = this.few = 0; this.on = this.won = false; this.m = {}; this.dir = 1; }
  begin(dir = 1) { this.dir = dir || 1; this.words.dir = this.dir; this.at = this.few = 0; this.m = {}; this.on = true; this.won = false; this.lost = ''; return this; }
  step(dt, s) { if (!this.on || this.won) return ''; const S = this.lesson.steps; s.dir = this.dir; if (this.lost) return ''; if (!S[this.at].done(this.m, s, dt)) { this.lost = S[this.at].gone?.(this.m, s, dt) || ''; const x = s.asked.roll * this.arrow; this.off = x > FEW.some ? 0 : (this.off || 0) + dt; this.few = x >= FEW.below || this.off >= FEW.off ? 0 : x > FEW.some ? this.few + dt : this.few; return this.lost ? 'lost' : ''; } this.m = {}; this.few = 0; if (++this.at < S.length) return 'step'; this.won = true; this.wins++; this.misses = 0; return 'done'; }
  end() { if (!this.on) return; this.on = false; if (!this.won) this.misses++; }
  get now() { return this.lesson.steps[Math.min(this.at, this.lesson.steps.length - 1)]; }
  get line() { return this.lost || this.now.late?.(this.m) || (this.few >= FEW.for ? 'Further out' : '') || this.now[this.misses >= MISSES && this.now.plain ? 'plain' : 'say'](this.words); }
  get arrow() { return this.lost ? 0 : (this.now.arrow || 0) * this.dir; }
  get low() { return !!this.now.low; }
  get part() { const n = this.lesson.steps.length; return Math.min(1, (this.wins + (this.won ? 0 : this.at / n)) / this.lesson.times); }
  get learned() { return this.wins >= this.lesson.times; }
}
