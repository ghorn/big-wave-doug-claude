// Every sound of the game, made in code: loops of broken water (surf.js), two of plain noise. No recordings. docs/SOUND.md has the numbers.
//   const sound = createSound(); addEventListener('pointerup', sound.unlock);     // nothing exists and nothing plays before a touch
//   each frame: sound.update(dt, { speed, wind, height, kind, wave: { height, dist, breaking, side }, inTube, under, spray });   now and then: sound.event('lip', 0.8);
// levels() is the whole mapping from the state of the ride to loudness and pitch, as one pure function.
import { CALLS, call } from '../life/voices.js'; import { LOOPS, RATE as SLOW, water, run, sides } from './surf.js'; import { TOYS, toys } from './toysound.js'; import { crashes, breakOf, PAIRS } from './crash.js'; import { gear, KNOCKS, answer } from './gearsound.js'; import { under as sunk, BLOWS } from './undersound.js'; import { motors, boats, foils, trains, paceOf, Boat, Ski, Foil, Train } from './motor.js'; import { TAKES, SPARE, take, arrives } from './takes.js';
 import { createTune } from './bossa.js';
const near = d => 4 / (4 + d); // how loud a small thing is, d metres off, against at his feet: as the ski in motor.js
const num = (x, a, b, or = a) => Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : or, mix = (a, b, f) => a + (b - a) * f, ease = (a, b, x) => { x = num((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, amp = dB => 10 ** (dB / 20);
// Silent since 22.2: they sounded wrong. The people's calls were a buzz through two resonances and came out as groans, a bubble was a bare rising beep, the foil's hum two beeps. The calls wait until something better is made; the hum is gone; bubbles are now a rush of many.
const PLAYED = { calls: false };
export const EVENTS = ['slap', 'takeoff', 'land', 'lip', 'spit', 'fall', 'bury', 'surface', 'thud', 'word', 'good', 'heart', 'gasp', 'sip', 'slurp', 'page', 'bud', 'dip', 'ember', 'sigh', 'cone', 'chord', 'peel', 'duck', 'grab', 'puff'], MUTED = 'wave-sound-muted';
const BIG = 15; // metres of face at which the wave is as loud as it gets: Nazare and Mavericks on a big day

// Keep at least this share of the smooth press. Move at most TEAR to the
// existing torn-water voice. Chatter keeps its old peak gain. Estimated levels, pending a listening check.
const SILK = 0.8, TEAR = 0.10, CHAT = 0.34;

// State in, targets out: linear gains and Hz. Finite and bounded whatever comes in.
export function levels(s = {}, out = {}) {
  const w = s.wave || {}, H = num(w.height, 0, 30), d = num(w.dist, 0, 3000, 400), b = num(w.breaking, 0, 1), U = num(s.speed, 0, 30), V = num(s.wind, 0, 40), y = num(s.height, -2, 3), tube = num(s.inTube, 0, 1), under = num(s.under, 0, 1), spray = num(s.spray, 0, 1), carve = num(s.carve, 0, 1), foil = s.kind === 'surffoil' || s.kind === 'wing';
  // The wave. 20 dB from 1 m to 15 m (a choice for small speakers, not a measurement), 13 dB for ten times the distance. Unbroken it is all but silent.
  const size = num(Math.log(Math.max(H, 0.3)) / Math.log(BIG), 0, 1), loud = H > 0.05 ? amp(17 * Math.log10(Math.min(H, 20) / BIG) - 13 * Math.log10(Math.hypot(d, 10) / 22)) * (0.03 + 0.97 * b ** 1.3) : 0, far = Math.exp(-d / 300);
  out.rumble = loud * mix(0.42, 0.72, size); out.rumbleHz = mix(190, 78, size); // the bigger, the deeper
  out.body = loud * mix(0.42, 0.85, size); out.bodyHz = mix(480, 240, size); // the part a phone's small speaker can still play
  out.wash = loud * mix(0.15, 0.09, size) * (0.15 + 0.85 * far); out.washHz = mix(700, 1500, far); // distance takes the highs first
  const B = breakOf(s.place); const full = mix(1.7, 1.35, size); /* as loud to the ear (dBA) as it was before its highs were taken down */ out.rumble *= mix(1.5, 1, size) * B.low; /* the lowest of the giants adds nothing to that, and only fills the limiter */ out.body *= full; out.wash *= full; out.wash *= B.hiss; out.body *= mix(1, B.low, 0.4); out.pan = num(w.side, -1, 1, 0) * 0.7 * (1 - 0.6 * tube);
  // The board. On the water it hisses, the faster the louder and brighter; a rail that bites tears at it, fuller and louder. In the air nothing. A foil that lifts off falls quiet: only its mast still cuts the water. s.shake: how the load on the hull jumps, see gearsound.js: chop under the board
  const wet = foil ? 1 - ease(0.02, 0.12, y) : 1 - ease(0.15, 0.3, y), air = 1 - under, fast = (U / 12) ** 1.5; out.hiss = air * (0.17 * Math.min(fast, 2.2) * wet + (foil ? 0.012 * Math.min(fast, 2) * (1 - wet) : 0) + 0.12 * spray + 0.42 * carve * wet * Math.min(1, U / 9)); out.hissHz = Math.max(700, 900 + 380 * U - 1500 * carve); out.hissRate = 0.8 + 0.022 * U;
  out.chop = air * wet * 0.6 * num(s.shake, 0, 0.8) * Math.min(1, U / 8); out.chopHz = 700 + 170 * U; out.chopRate = 0.7 + 0.035 * U;
  // His rail, s.rail in g and s.slip 0 to 1, from the forces of the ride and not from what is pressed. The more he has on it, the fuller it presses, low and dense, under the hiss. Where it slides the pressing gives way, and the water tears off in rags. So one hears how much it still holds before one sees it
  const rail = num(s.rail, 0, 3), slip = num(s.slip, 0, 1), go = wet * air * Math.min(1.2, U / 9); out.press = foil ? 0 : 0.9 * go * ease(0.06, 0.25, rail) * Math.tanh(0.9 * rail) * (1 - 0.8 * slip); out.pressHz = 520 - 130 * ease(0.2, 1.3, rail);
  // Between lying in the water and running on it a board pushes a heap of water: it rushes, dull and full, and is behind him once it runs. That is the moment a wave takes him (carve.js: heap)
  const press = out.press;
  const heap = foil ? 0 : air * num(s.heap, 0, 1); out.press = Math.hypot(out.press, mix(0.15, 0.45, ease(0.5, 4.5, H)) * heap); /* a small wave pushes less */ out.pressHz += 160 * heap * (1 - ease(0.2, 0.5, rail));
  // The signed 3D mark already includes contact and load. Do not gate it a
  // second time by Carve's path acceleration. Standalone near inputs need that gate.
  const cue = foil ? 0 : s.railCue === undefined ? num(s.near, 0, 1) * ease(0.05, 0.25, rail) : Math.abs(num(s.railCue, -1, 1, 0));
  const tear = cue * Math.min((1 - SILK) * press, TEAR * go * (1 - slip));
  out.press -= tear;
  out.chat = CHAT * go * cue * (1 - 0.8 * slip); out.chatHz = 560 + 18 * U;
  out.skid = foil ? 0 : 0.4 * go * slip + tear; out.skidHz = 1100 + 60 * U; out.hiss *= 1 - 0.35 * slip;
  // Still water laps at him and at what he stands on: what is left when nothing breaks and he hardly moves. Wind makes more of it; at speed the board's own hiss takes its place. A pause has no wind, and none of this. How loud: by judgement, some 15 dB under a small wave near by
  out.lap = V > 0 && !s.only && s.kind ? air * (1 - 0.9 * tube) * mix(0.016, 0.034, ease(0, 9, V)) * (1 - 0.75 * ease(2, 9, U)) * mix(1, 0.5, ease(0.1, 0.6, y)) : 0; out.lapHz = 1500 + 160 * V;
  // Wind in the ears: 46 dB for ten times the wind (measured at ears: 45 to 50)
  out.wind = air * (1 - 0.65 * tube) * 0.23 * (Math.min(V, 26) / 20) ** 2.3; out.windHz = 260 + 60 * V;
  // A wing that is not full beats: harder and quicker with the wind it feels
  out.cloth = air * num(s.luff, 0, 1) * 0.5 * Math.min(1.3, (V / 11) ** 1.7); out.clothHz = 900 + 260 * V; out.clothRate = 0.6 + 0.05 * V;
  out.tube = 0.6 * tube * air; out.walls = 0.55 * tube * air; out.closeHz = mix(15000, 1300, tube ** 0.7); // inside: the open highs go, the middle comes forward
  out.topHz = 16000 * (260 / 16000) ** ease(0, 1, under); out.deep = 0.32 * under; out.wave = mix(1, 0.7, under); // under water only the lows are left
  // Held down, s.held: { deep m, churn, near }: the deeper, the duller; the water that tears at him close to his ears; the next wave comes as a rumble through the water, from all sides
  const h = under > 0.5 && s.held, m = h ? num(h.deep, 0, 12) : 0, churn = h ? num(h.churn, 0, 1) : 0, near = h ? num(h.near, 0, 1) : 0; if (h) { out.topHz *= mix(1.25, 0.6, ease(0.5, 6, m)); out.wave *= mix(1, 0.45, ease(0.5, 6, m)); out.deep += 0.52 * near; out.pan *= 0.2; } out.churn = h ? 0.14 + 0.54 * churn : 0; out.churnHz = mix(300, 1500, churn) * mix(1.2, 0.6, ease(0.5, 6, m)); // never quite still, never safe
  // Buds in her ears, s.buds: the sea is far away, behind a wall, and there is music (bossa.js)
  if (s.buds > 0 && under < 0.5) { out.topHz = Math.min(out.topHz, 420); for (const k of ['wave', 'hiss', 'wind', 'tube', 'chop', 'cloth', 'lap', 'press', 'chat', 'skid']) out[k] *= 0.45; }
  return out;
}
// How loud water lands: height of the wave and distance, both m
const strike = (H, d) => H > 0.05 ? amp(17 * Math.log10(Math.min(H, 20) / BIG) - 13 * Math.log10(Math.hypot(d, 10) / 22)) : 0;
const AFAR = 300; // m: how far off the rest of the break is taken to be. A choice
// Slow motion, as in a film: the sea goes deeper and duller. Nothing at 0.75 times the speed, a little at 0.5, clearly at 0.25 and below. Voices, his own sounds and the engine stay as they are. By judgement
export const slowed = (pace, out = {}) => { const k = num(Math.log(0.75 / num(pace, 0.05, 1, 1)) / Math.log(3), 0, 1.3); out.pitch = 2 ** (-0.5 * k); out.open = 2 ** (-0.9 * k); return out; };
const DULLER = ['pressHz', 'chatHz', 'skidHz', 'rumbleHz', 'bodyHz', 'washHz', 'hissHz', 'chopHz', 'clothHz', 'lapHz', 'windHz'], LOWER = ['hissRate', 'chopRate', 'clothRate'];
export const GAINS = ['rumble', 'body', 'wash', 'hiss', 'wind', 'tube', 'deep', 'wave', 'churn', 'chop', 'cloth', 'walls', 'lap', 'press', 'chat', 'skid'], PITCHES = ['pressHz', 'chatHz', 'skidHz', 'chopHz', 'clothHz', 'lapHz', 'hissRate', 'chopRate', 'clothRate', 'rumbleHz', 'bodyHz', 'washHz', 'hissHz', 'windHz', 'closeHz', 'topHz', 'churnHz'];

// One-off sounds: layers of [noise, filter, Hz from, Hz to, Q, rise s, fall s, peak]
const CLOSE = new Set(['sip', 'page', 'bud', 'ember', 'sigh', 'cone']); /* so close to her that they are heard beside a big sea too: up to twice as loud there */
const QUIET = new Set(['heart', 'page', 'bud']), SHOTS = {
  lip: [['red', 'lowpass', 340, 70, 0.7, 0.012, 1.3, 2.2], ['white', 'bandpass', 1200, 450, 0.5, 0.02, 1.2, 3]],
  // A page; a bud finding its place. Her straw is in gearsound.js
  page: [['white', 'bandpass', 2600, 1500, 0.9, 0.03, 0.09, 0.3]], bud: [['red', 'lowpass', 420, 160, 0.7, 0.012, 0.07, 0.28], ['white', 'bandpass', 1900, 900, 0.7, 0.006, 0.035, 0.2]],
  heart: [['red', 'lowpass', 85, 60, 0.5, 0.02, 0.16, 1.7]], // felt more than heard, and only once he has been down for a while: a loud one beat out a tune
};
export function noise(n, red, rate, seed = 7) { // a loop without a seam: its end is blended into its beginning
  const f = Math.floor(n / 8), x = new Float32Array(n + f), leak = Math.exp(-2 * Math.PI * 35 / rate); let q = seed, low = 0, sum = 0; for (let i = -2000; i < x.length; i++) { q = q * 16807 % 2147483647; const w = q / 1073741823.5 - 1; low = low * leak + w; if (i >= 0) x[i] = red ? low : w; }
  for (let i = 0; i < f; i++) { const a = i / f * Math.PI / 2; x[i] = x[i] * Math.sin(a) + x[n + i] * Math.cos(a); } const y = x.subarray(0, n); for (const v of y) sum += v * v; const k = 0.25 / Math.sqrt(sum / n); for (let i = 0; i < n; i++) y[i] = Math.max(-1, Math.min(1, y[i] * k)); return y;
}
export const limit = x => { const a = Math.abs(x), k = 0.6; return a <= k ? x : Math.sign(x) * (k + 0.34 * Math.tanh((a - k) / 0.34)); }; // untouched up to -4.4 dBFS, never past 0.94

// The two loops, made while the page loads.
const RATE = 48000; let loops = null, going = null; function* make() { const o = { white: noise(Math.round(RATE * 3.1), false, RATE) }; yield; o.red = noise(Math.round(RATE * 7.3), true, RATE, 11); yield; for (const k in LOOPS) o[k] = sides(yield* water(LOOPS[k])); o.toys = yield* toys(); o.crash = yield* crashes(); o.gear = { ...yield* gear(), ...yield* sunk() }; o.motor = yield* motors(); yield* fill(o); return o; }
// What the first touch needs at once, already in the player's own memory: copied there on the spot it cost half a picture. An old browser without AudioBuffer of its own does it at the touch
const STEADY = ['skin', 'chat', 'skid', 'chop', 'cloth', 'lap', 'ear', 'weight', 'tumble'], filled = new Map(), copy = (b, a) => { a.forEach((x, i) => b.copyToChannel(x, i)); return b; }, walls_ = new Map(), wallsAt = rate => { let a = walls_.get(rate); if (!a) walls_.set(rate, a = answer(rate)); return a; };
function* fill(o) { if (typeof AudioBuffer !== 'function') return; try { wallsAt(RATE); yield; for (const [a, rate] of [[[o.white], RATE], [[o.red], RATE], [o.roar, SLOW], [o.froth, SLOW], [o.rush, SLOW], ...STEADY.map(k => [o.gear[k], SLOW])]) { filled.set(a[0], { a, rate, b: copy(new AudioBuffer({ length: a[0].length, numberOfChannels: a.length, sampleRate: rate }), a) }); yield; } } catch { filled.clear(); } }
// The boat's two loops: made when the first boat is there, 2 ms with each update, or all at once for a film
const OTHERS = { boat: { make: boats, of: Boat, parts: ['boat', 'wash'], loops: null, on: null }, efoil: { make: foils, of: Foil, parts: ['whine', 'screw'], loops: null, on: null }, train: { make: trains, of: Train, parts: ['blast', 'roll'], loops: null, on: null, pace: 0 } }, otherLoops = (who, all = false, now = () => performance.now(), speed = 0) => { const o = OTHERS[who]; if (who === 'train' && o.pace !== paceOf(speed)) { o.pace = paceOf(speed); o.loops = o.on = null; } /* another size of wave: it runs at another speed */ if (o.loops) return o.loops; o.on ||= o.make(speed); const t = now(); do { const r = o.on.next(); if (r.done) { o.on = null; return o.loops = r.value; } } while (all || now() - t < 2); return null; };
const waiting = new Set(), there = L => { loops = L; going = null; for (const f of waiting) f(); waiting.clear(); }; let soon = false; // waiting: who was touched before the loops were done
export const prepare = () => { if (!loops) there(run(going ||= make())); return loops; }; // all of it at once, near two seconds of work: for a film and for tests, never while he plays
export const prepareSoon = (wait = f => setTimeout(f, 12), now = () => performance.now()) => { if (loops) return; soon = true; going ||= make(); const step = () => { if (loops || !going) return; const t = now(); do { const r = going.next(); if (r.done) return there(r.value); } while (now() - t < 3); wait(step); }; wait(step); }; // some 3 ms at a time, between the pictures
// The same in a thread of its own (noises.js), so that it is done when the page has loaded and the page does nothing for it but take it over. Where that fails, a little at a time
export const prepareBeside = (worker = () => new Worker(new URL('./noises.js', import.meta.url), { type: 'module' })) => {
  if (loops || soon) return; soon = true; let w = null; const done = () => { clearTimeout(late); w?.terminate(); w = null; }, self = () => { if (w) { done(); prepareSoon(); } }, late = setTimeout(self, 20000);
  try { w = worker(); } catch { done(); prepareSoon(); return; } w.onerror = self; w.onmessage = ({ data }) => { if (!w) return; done(); if (loops) return; going = (function* () { yield* fill(data); return data; })(); prepareSoon(); };
};
function build(ctx) {
  const N = {}, gain = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g; }, filter = (type, f, Q = 0.7) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = Q; return x; }, chain = (...a) => { a.reduce((p, q) => (p.connect(q), q)); return a[a.length - 1]; };
  const wave = (a, rate = RATE) => { const f = filled.get(a[0]); return f && f.rate === rate && f.a.length === a.length && f.a.every((x, i) => x === a[i]) ? f.b : copy(ctx.createBuffer(a.length, a[0].length, rate), a); }, L = prepare(), white = wave([L.white]), red = wave([L.red]), roar = wave(L.roar, SLOW), froth = wave(L.froth, SLOW), rush = wave(L.rush, SLOW), started = [];
  // A loop that is left to run is heard coming round. So each stays in one place of its water for a few seconds only, then goes on from another, in a soft change of 0.9 s: as loud on the way as before and after.
  const FADE = 0.9, UP = Float32Array.from({ length: 33 }, (_, i) => Math.sin(i / 32 * Math.PI / 2)), DOWN = UP.slice().reverse(), loops = []; let seed = 9; const luck = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const loop = (buffer, rate) => { const out = gain(1), o = { connect: x => out.connect(x), level(k) { out.gain.value = k; }, due: 0, on: null, stop(t = 0) { o.on?.s.stop(t); }, playbackRate: { setTargetAtTime(v, t, tau) { rate = v; o.on.s.playbackRate.setTargetAtTime(v, t, tau); } },
    turn(t) { const s = ctx.createBufferSource(), g = gain(o.on ? 0 : 1), old = o.on; s.buffer = buffer; s.loop = true; s.playbackRate.value = rate; s.connect(g); g.connect(out); s.start(t, luck() * buffer.duration * 0.999); if (old) { g.gain.setValueCurveAtTime(UP, t, FADE); old.g.gain.setValueCurveAtTime(DOWN, t, FADE); old.s.onended = () => old.g.disconnect(); old.s.stop(t + FADE + 0.05); } o.on = { s, g }; o.due = t + FADE + 0.3 + (0.25 + 0.4 * luck()) * buffer.duration; } }; o.turn(ctx.currentTime); started.push(o); loops.push(o); return o; }, unloop = (o, t) => { for (const a of [started, loops]) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); } o.stop(t); }; N.turn = t => { for (const o of loops) if (t >= o.due) { o.turn(t); return; } }; /* one at a time */ const sine = f => { const o = ctx.createOscillator(); o.frequency.value = f; o.start(); started.push(o); return o; };
  N.pitch = 1; /* of the sea: under 1 in slow motion */ const surf = loop(roar, 1), deep = loop(roar, 0.83), /* not the same water twice at once: the two would cancel where they meet, and the loop would be heard coming round */ foam = loop(froth, 1), G = {}, own = k => (G[k] = loop(wave(L.gear[k], SLOW), 1)), P = N.params = {}, voice = (name, src, type, f, Q) => { const x = filter(type, f, Q), g = gain(); chain(src, x, g); P[name] = g.gain; P[name + 'Hz'] = x.frequency; return g; };
  const out = N.out = gain(0), shape = ctx.createWaveShaper(), curve = new Float32Array(4097), top = filter('lowpass', 16000), half = gain(0.25), floor = filter('highpass', 32, 0.7); for (let i = 0; i < 4097; i++) curve[i] = limit((i / 2048 - 1) * 4); shape.curve = curve; P.topHz = top.frequency; const bus = N.bus = gain(1); let hits = gain(1), inner = gain(1); hits.connect(floor); inner.connect(half); N.forget = () => { hits.disconnect(); inner.disconnect(); hits = gain(1); inner = gain(1); hits.connect(floor); inner.connect(half); }; /* single sounds that have begun run out unheard: he has been away */ chain(bus, floor, top, half, shape, out, ctx.destination);
  const waves = gain(1); P.wave = waves.gain; for (const g of [voice('rumble', deep, 'lowpass', 120, 0.7), voice('body', surf, 'bandpass', 400, 0.6), voice('wash', foam, 'bandpass', 1800, 0.45)]) g.connect(waves);
  const close = filter('lowpass', 15000, 0.5), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1); P.closeHz = close.frequency; P.pan = pan.pan; chain(waves, close, pan, bus);
  const send = gain(); P.tube = send.gain; chain(waves, send, filter('bandpass', 380, 0.7), bus); // walled in: fuller in the middle, one wide swell. An echo that fed itself stood here and rang at fixed notes
  const under = gain(1), echo = ctx.createConvolver(), walls = gain(); P.walls = walls.gain; echo.normalize = false; echo.buffer = wave(wallsAt(ctx.sampleRate), ctx.sampleRate); /* what he and his board do comes back from the walls of the tube; the wave itself does not, or its steady roar would ring */ chain(walls, echo, floor); under.connect(bus); under.connect(walls); hits.connect(walls); voice('hiss', own('skin'), 'lowpass', 3000, 0.4).connect(under); voice('press', loop(wave(L.gear.skin, SLOW), 0.55), 'bandpass', 480, 0.6).connect(under); voice('chat', own('chat'), 'bandpass', 800, 0.5).connect(under); voice('skid', own('skid'), 'bandpass', 1500, 0.45).connect(under); voice('chop', own('chop'), 'lowpass', 1500, 0.5).connect(under); voice('cloth', own('cloth'), 'lowpass', 2500, 0.5).connect(bus); voice('lap', own('lap'), 'lowpass', 1800, 0.5).connect(bus); voice('wind', own('ear'), 'lowpass', 600, 0.4).connect(bus); P.hissRate = G.skin.playbackRate; P.chopRate = G.chop.playbackRate; P.clothRate = G.cloth.playbackRate; voice('deep', own('weight'), 'lowpass', 400, 0.4).connect(half); voice('churn', own('tumble'), 'lowpass', 600, 0.4).connect(half);
  N.voices = 0; N.room = k => { const now = ctx.currentTime, d = bus.gain; d.cancelScheduledValues(now); d.setTargetAtTime(1 - 0.5 * k, now, 0.025); d.setTargetAtTime(1, now + 0.3, 0.2); }; /* the steady sounds make room for a moment */ N.shot = (name, strength) => { if (!QUIET.has(name)) N.room(strength); for (const [src, type, f0, f1, Q, up, down, peak] of SHOTS[name]) { if (N.voices >= 8) return; const s = ctx.createBufferSource(), x = filter(type, f0, Q), g = gain(), t = ctx.currentTime, end = t + up + down; s.buffer = src === 'red' ? red : white; s.loop = true; x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(f1, end); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak * strength, t + up); g.gain.setTargetAtTime(0, t + up, down / 7); chain(s, x, g, hits); N.voices++; s.onended = () => { N.voices--; g.disconnect(); }; s.start(t, (t * 1.7) % 3); s.stop(end); } };
  // Air going past his ears: a short rush of many bubbles out of the loop, dull for large ones and brighter for small. Never one alone.
  let rushes = 0; N.bubble = (hz, k) => { if (N.voices >= 7 || rushes >= 3) return; const t = ctx.currentTime, s = ctx.createBufferSource(), x = filter('lowpass', Math.min(3200, 500 + 1.4 * hz), 0.4), g = gain(0), T = 0.35 + 90 / hz; s.buffer = rush; s.loop = true; s.playbackRate.value = 0.8 + hz / 5000; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.45 * k, t + 0.4 * T); g.gain.linearRampToValueAtTime(0, t + T); chain(s, x, g, half); N.voices++; rushes++; s.onended = () => { N.voices--; rushes--; g.disconnect(); }; s.start(t, (t * 1.7) % 5); s.stop(t + T); };
  // A toy: one of its few sounds, never the same twice running, a little higher or lower each time. A soft touch is duller, not only quieter. At most five toys at once, however many are out: then a new one takes the place of the faintest, if that is fainter by now than the new one begins.
  N.deeper = t => { for (const [o, r] of [[surf, 1], [deep, 0.83], [foam, 1]]) o.playbackRate.setTargetAtTime(r * N.pitch, t, 0.08); };
  let played = 0, busy = 0, falls = 0; const T = {}, C = {}, out_ = []; const cut = (q, all, i) => q.b[i] ||= wave([all[i]], SLOW), pair = (kind, i) => (C[kind] ||= { at: 0, b: [] }).b[i] ||= wave(PAIRS[i].map(q => L.crash[kind][q]), SLOW);
  // What a fall needs is copied into the player's own memory before it is wanted, one piece at a time, or several come in the very picture in which he hits the water. B: how this wave breaks. False when all is there
  let todo = null, of = null; N.ahead = B => { if (of !== B) { of = B; todo = []; if (B.far) PAIRS.forEach((_, i) => todo.push(() => pair('thunder', i))); for (const kind of [...Object.keys(KNOCKS), ...Object.keys(BLOWS)]) L.gear[kind].forEach((_, i, all) => todo.push(() => cut(Q[kind] ||= { on: 0, b: [] }, all, i))); PAIRS.forEach((_, i) => todo.push(() => pair(B.crash, i))); for (const k in L.motor) todo.push(() => { M[k] ||= { of: L.motor[k], b: wave(L.motor[k], SLOW) }; }); } todo.pop()?.(); return todo.length > 0; };
  // Water that lands, k: how loud, H: m of the wave, d: m away, dull: 0 to 1. Heard after the way it had to come, the bigger the deeper, through all that the wave goes through. At most five; the main one always finds room.
  N.crash = (kind, k, H, d, main = false, dull = 0) => { const b = C[kind] ||= { at: 0, b: [] }, i = b.at % PAIRS.length; if (falls >= 5 && !(main && falls < 7)) return; const s = ctx.createBufferSource(), x = filter('lowpass', Math.max(180, (3200 + 7000 * Math.exp(-d / 22)) * (main ? 1 : 0.5 + 0.7 * ((played * 0.382) % 1)) * Math.exp(-d / 400) * (1 - 0.94 * dull)), 0.4), y = filter('highshelf', 1100), g = gain(1.35 * k), t = ctx.currentTime + Math.min(3, d / 340); y.gain.value = -9 * (1 - Math.exp(-d / 12)); /* what is measured of real surf falls some 8 dB an octave above 1 kHz */ played++; s.buffer = pair(kind, i); b.at++; s.playbackRate.value = N.pitch * num((H / 5) ** -0.22, 0.72, 1.3) * (0.93 + 0.14 * ((played * 0.618) % 1)); chain(s, x, y, g, waves); falls++; s.onended = () => { falls--; g.disconnect(); }; s.start(t); s.stop(t + s.buffer.duration / s.playbackRate.value); }; N.toy = (kind, k, side, far = 0) => { const K = TOYS[kind], q = T[kind] ||= { at: -1, on: 0, b: [] }, t = ctx.currentTime, loud = k * near(far) * K.loud; if (t - q.at < 0.04) return false;
    if (busy >= 5 || q.on >= K.most) { let old = null, least = loud; for (const o of out_) if (busy >= 5 && q.on < K.most || o.kind === kind) { const now = o.loud * Math.exp(-5 * Math.max(0, t - o.t) / o.long); /* all but gone at its end */ if (now < least) { least = now; old = o; } } if (!old) return false; old.off(); old.g.gain.setTargetAtTime(0, t, 0.008); old.s.stop(t + 0.06); } q.at = t; const s = ctx.createBufferSource(), x = filter('lowpass', 500 + (400 + 13000 * k * k) * Math.exp(-far / 90), 0.5), g = gain(k * near(far)), p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1); played++; s.buffer = cut(q, L.toys[kind], played % L.toys[kind].length); s.playbackRate.value = 0.92 + 0.16 * ((played * 0.618) % 1); if (p.pan) p.pan.value = side; chain(s, x, g, p, hits); busy++; q.on++; const o = { s, g, kind, loud, t: t + far / 340, long: s.buffer.duration, off() { const i = out_.indexOf(o); if (i >= 0) { out_.splice(i, 1); busy--; q.on--; } } }; out_.push(o); s.onended = () => { o.off(); p.disconnect(); }; s.start(t + far / 340); s.stop(t + far / 340 + s.buffer.duration / s.playbackRate.value); return true; };
  // Something under him or in his hands: one of three, a little higher or lower each time, a soft one duller. wait: s until it is heard
  const Q = {}; N.knock = (kind, k, wait = 0, side = 0) => { const q = Q[kind] ||= { on: 0, b: [] }; if (q.on >= (KNOCKS[kind] || BLOWS[kind]).most) return false; const s = ctx.createBufferSource(), x = filter('lowpass', 1100 + 13000 * k, 0.5), g = gain(k ** 0.8), p = side && ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1), t = ctx.currentTime + wait; if (p.pan) p.pan.value = side; played++; s.buffer = cut(q, L.gear[kind], played % L.gear[kind].length); { const T = KNOCKS[kind] || BLOWS[kind], up = (T.soft || 0) * (1 - Math.min(1, k)) ** 1.5; if (up > 0.002) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k ** 0.8, t + up); } } /* only what is hard begins hard: a soft one swells, or it is a shot */ s.playbackRate.value = (kind === 'slap' || kind === 'land' ? 1.12 - 0.2 * k : 1) * (KNOCKS[kind]?.steady ? 1 : 0.93 + 0.14 * ((played * 0.618) % 1)); chain(s, x, g, p, BLOWS[kind]?.in ? inner : hits); q.on++; s.onended = () => { q.on--; p.disconnect(); }; s.start(t); s.stop(t + s.buffer.duration / s.playbackRate.value); return true; };
  N.call = (name, o) => { if (N.voices >= 7) return false; N.voices++; call(ctx, hits, white, name, o, () => { N.voices--; }); return true; };
  // A real recording, from where the animal is: one take of its kind, a little higher or lower each time. Under everything he does: it never makes the rest quieter.
  const cries = new Set(); N.uncry = () => { for (const g of cries) g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); }; /* the ride stands still: so do they */ N.cry = (b, kind, { d, side, pick, rate }) => { if (N.voices >= 6 || cries.size >= 2) return false; const C = TAKES[kind].cut, [at, secs] = C[pick % C.length], A = arrives(kind, d), s = ctx.createBufferSource(), x = filter('lowpass', A.hz, 0.4), g = gain(A.gain), p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1), t = ctx.currentTime; if (p.pan) p.pan.value = 0.6 * side; s.buffer = b; s.playbackRate.value = rate; chain(s, x, g, p, bus); N.voices++; cries.add(g); s.onended = () => { N.voices--; cries.delete(g); p.disconnect(); }; s.start(t, at - SPARE, secs + 2 * SPARE); s.stop(t + (secs + 2 * SPARE) / rate + 0.05); return true; };
  N.tune = createTune(ctx, half, white); // A jet ski: its two loops run only while one is near. m: what Ski.step gives, or null when it is gone
  let ski = null; const M = {}; N.motor = m => { const t = ctx.currentTime, X = OTHERS[m?.of], Z = X ? X.loops : L.motor, [E, J] = X ? X.parts : ['engine', 'jet']; if (!m || !Z || ski && ski.Z !== Z) { if (ski) { const { g, s } = ski; ski = null; g.gain.setTargetAtTime(0, t, 0.12); for (const q of s) unloop(q, t + 0.9); s[0].on.s.onended = () => g.disconnect(); } if (!m || !Z) return; }
    if (!ski) { const g = gain(0), p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1), part = (k, Q, name) => { const s = loop(M[name]?.of === Z[name] ? M[name].b : (M[name] = { of: Z[name], b: wave(Z[name], SLOW) }).b, k === 'engine' ? m.rate : 1) /* it moves on like all steady sounds: he is pulled along behind it for half a minute, and there the same 6 s were heard again and again */, x = filter('lowpass', m[k + 'Hz'], Q), v = gain(m[k]); chain(s, x, v, p); return { s, x, v }; }, e = part('engine', 0.5, E), j = part('jet', 0.4, J), low = loop(M[J].b, 0.84) /* its water twice, one a little slower: the sled brings him home for half a minute with this right beside his ear, and one alone let the same splash come again and again */; for (const s of [j.s, low]) s.level(0.71); chain(low, j.x); chain(p, g, bus); if (p.pan) p.pan.value = m.pan; g.gain.setTargetAtTime(1, t, 0.15); ski = { g, p, e, j, s: [e.s, j.s, low], Z }; return; }
    const set = (a, v) => a.setTargetAtTime(v, t, 0.06), { e, j, p } = ski; set(e.s.playbackRate, m.rate); set(e.x.frequency, m.engineHz); set(e.v.gain, m.engine); set(j.x.frequency, m.jetHz); set(j.v.gain, m.jet); if (p.pan) set(p.pan, m.pan); };
  N.stop = () => { out.disconnect(); N.tune.stop(); N.motor(null); for (const s of started) try { s.stop(); } catch { /* already stopped */ } bus.disconnect(); hits.disconnect(); inner.disconnect(); }; return N;
}

const FADE_OUT = [0.005, 0.025], RISE = 0.12;
export function createSound({ win = globalThis, doc = win.document, storage, context } = {}) {
  let ctx = null, N = null, gone = false, asleep = 0, age = 1, clock = 0, woke = 0, foam = 0, thick = 0, grown = 0, curtain = 0, next = 0, small = 0, breath = false, ebb = 0, far = 6, roll = 5, wave = null, shed = 0, held = 0, sea = 0, drew = 0, dip = 0, sank = 9, over = 0, hung = 0, sink = 0, flew = false, told = -1; let shown = 1; const slow = slowed(1), HAND = { slap: 'slap', land: 'land', takeoff: 'push', spit: 'spit', fall: 'fall', surface: 'surface', gasp: 'gasp', thud: 'thud', word: 'word', good: 'good', sip: 'sip', slurp: 'slurp', clasp: 'clasp', pat: 'pat', dip: 'dip', ember: 'ember', sigh: 'sigh', cone: 'cone', chord: 'chord', peel: 'peel', duck: 'duck', grab: 'grab', puff: 'puff' }; const chance = () => (roll = roll * 16807 % 2147483647) / 2147483647, goal = {}, sent = {}, last = {}, store = () => { try { return storage ?? win.localStorage; } catch { return null; } };
  let muted = false; try { muted = store()?.getItem(MUTED) === '1'; } catch { /* private window: not remembered */ }
  // Keep the speaker preference independent of app activity. A visible page can
  // be out of focus, and pagehide can precede the change in visibility.
  let blurred = doc?.hasFocus?.() === false, parked = false, frozen = false, fresh = false;
  const hidden = () => !!doc?.hidden || doc?.visibilityState === 'hidden';
  const inactive = () => blurred || parked || frozen || hidden(), silent = () => muted || inactive();
  // The speaker button gets a short fade. Leaving the app cannot wait for it.
  let up = true, from = 0, since = 0, quietAt = 0, halted = false; const loud = t => up ? 1 - (1 - from) * Math.exp(-Math.max(0, t - since) / RISE) : from * num(1 - (t - since - FADE_OUT[0]) / (FADE_OUT[1] - FADE_OUT[0]), 0, 1), done = () => !up && ctx.currentTime >= since + FADE_OUT[1];
  const stop = () => {
    win.clearTimeout?.(asleep); asleep = 0;
    const c = ctx;
    if (!c || context || c.state === 'closed' || halted && c.state === 'suspended') return;
    halted = true;
    try {
      // A slow suspension can finish after a fast trip back to the app.
      Promise.resolve(c.suspend()).then(() => { if (c === ctx && !silent() && c.state === 'suspended') wake(); }).catch(() => {});
    } catch { /* interrupted */ }
  };
  const rest = (tries = 5) => { win.clearTimeout?.(asleep); if (!ctx || context) return; if (done()) stop(); else asleep = win.setTimeout?.(() => { if (!silent()) return; if (done() || tries < 1 || ctx?.state !== 'running') stop(); else rest(tries - 1); }, 45); };
  const fade = () => { if (!N) return; const t = ctx.currentTime, g = N.out.gain, on = !silent(); if (on !== up || !since) { let v = since ? loud(t) : 0; if (on && since && (done() || Date.now() - quietAt > 500)) { v = 0; still(0); N.forget(); } /* nothing of what was: not a crash of minutes ago, nor its loudness */ if (!on) quietAt = Date.now(); g.cancelScheduledValues(t); if (on) { g.setValueAtTime(v, t); g.setTargetAtTime(1, t, RISE); } else { g.setValueAtTime(v, t + FADE_OUT[0]); g.linearRampToValueAtTime(0, t + FADE_OUT[1]); } up = on; from = v; since = Math.max(t, 1e-9); } if (!on) rest(); };
  // Every steady sound to nothing; the next update brings back what is there then
  const still = tau => { const t = ctx.currentTime; for (const k of GAINS) { sent[k] = 0; const p = N.params[k]; if (!p) continue; if (tau) p.setTargetAtTime(0, t, tau); else { p.cancelScheduledValues?.(t); p.setValueAtTime?.(0, t); } } foam = thick = grown = sea = 0; motor = rider = null; N.motor(null); N.tune.step(false); };
  const changed = () => {
    if (!ctx) return;
    // An interruption can reveal a hidden page before its visibility event.
    // Also stop any restart by the system or an earlier resume.
    if (inactive()) { if (!fresh || ctx.state === 'running') activity(); return; }
    if (ctx.state === 'running') { if (muted) stop(); else woke = 0; }
  };
  const wake = () => {
    const c = ctx;
    if (!c || silent() || context) return;
    win.clearTimeout?.(asleep);
    if (halted || c.state !== 'running') {
      halted = false;
      try { Promise.resolve(c.resume()).then(() => { if (c === ctx) changed(); }).catch(() => {}); } catch { /* interrupted */ }
    }
  };
  // A phone takes the sound away: a call, an alarm, the assistant. Most of it ends without a touch, and with thumbs that never leave the glass none comes. So every update looks whether the player runs and its clock goes on, and asks again once a second.
  // Safari also has a state in which it says "running" and its clock stands still (WebKit bug 276016): to stop it and start it again helps there, as is told. If that does not, the next touch makes a new one.
  let ran = false, heardAt = -1, movedAt = 0, lookedAt = 0, askedAt = 0, stuck = false; const alive = () => { if (context) return true; const now = Date.now(), t = ctx.currentTime; if (now - lookedAt > 500) movedAt = now; /* we were away ourselves */ lookedAt = now;
    if (ctx.state === 'running') { if (t !== heardAt) { heardAt = t; movedAt = now; ran = true; stuck = false; woke = 0; return true; } if (now - movedAt < 1200) return true; stuck = true; if (now - askedAt > 2000) { askedAt = now; const c = ctx; Promise.resolve(c.suspend()).then(() => { if (c === ctx && !silent()) { halted = true; wake(); } }).catch(() => {}); } return false; }
    if (ran && now - askedAt > 1000) { askedAt = now; woke ||= now; wake(); } return false; };
  const skis = {}; let motor = null, rider = null;
  const clear = () => {
    N?.stop(); N = null; up = true; from = since = 0;
    motor = rider = null; for (const k in skis) skis[k] = null;
    for (const k in sent) delete sent[k];
    foam = thick = grown = curtain = sea = dip = 0; age = 1; heardAt = -1;
  };
  const drop = () => {
    ran = stuck = halted = false; clear();
    const c = ctx; ctx = null;
    if (c && !context) { c.removeEventListener?.('statechange', changed); Promise.resolve(c.close?.()).catch(() => {}); }
  };
  // The steady sounds stay as they were told last. When nobody tells them any more (another page, a replay, a picture that failed) they must not hang in the air: after a moment they go quiet by themselves, and the next update brings them back.
  const hush = () => { if (!N || context || !(lookedAt > 0) || Date.now() - lookedAt < 1500) return; lookedAt = 0; still(0.15); }; const guard = win.setInterval?.(hush, 700);
  // Silence and disconnect this mix in the event itself, even if the clock
  // has stopped, suspend is refused, or no more frames or timers run. Keep
  // the unlocked context but discard queued impacts, echoes and motor sounds.
  const activity = () => {
    if (!ctx) return;
    if (!inactive()) { wake(); return; }
    if (hidden()) blurred = true;
    fresh = true;
    if (N) {
      const g = N.out.gain;
      try { g.cancelScheduledValues(0); g.setValueAtTime(0, ctx.currentTime); } catch { /* still disconnect below */ }
      clear();
    }
    stop(); // the context may exist before any of its loops are ready
  };
  const seen = () => {
    if (!hidden()) blurred = doc?.hasFocus?.() === false;
    activity();
  };
  // A new press can restore focus in split view. A pointerup on the way
  // out, a timer or a late update is never evidence that the player returned.
  const focus = () => { blurred = false; activity(); };
  const press = e => { if (blurred && e?.isTrusted && !hidden() && !parked && !frozen) focus(); };
  const SIGNS = [
    [doc, 'visibilitychange', seen],
    [doc, 'freeze', () => { frozen = true; activity(); }], [doc, 'resume', () => { frozen = false; activity(); }],
    [win, 'pagehide', () => { parked = true; activity(); }], [win, 'pageshow', () => { parked = frozen = false; seen(); }],
    [win, 'blur', () => { blurred = true; activity(); }], [win, 'focus', focus],
    [win, 'pointerdown', press], [win, 'keydown', press]
  ];
  for (const [o, name, f] of SIGNS) o?.addEventListener?.(name, f, f === press);
  const late = () => {
    if (gone || !ctx || N || fresh) return;
    if (inactive()) { activity(); return; }
    try { N = build(ctx); fade(); } catch (e) { console.warn('no sound', e?.message); drop(); }
  };
  const sound = {
    get muted() { return muted; }, get running() { return !!ctx && (!!context || ctx.state === 'running') && !silent(); }, get context() { return ctx; },
    // Call it on every touch: the first makes the sound, later ones wake it after a call or a locked screen. iOS sometimes leaves a context that will not wake; then the next touch makes a new one.
    unlock() {
      if (gone || muted) return false;
      if (inactive()) { activity(); return false; }
      const now = Date.now(); if (ctx && !context && (stuck || ctx.state !== 'running' && woke && now - woke > 1500)) drop();
      if (!ctx) { const C = win.AudioContext || win.webkitAudioContext; if (!C && !context) return false; try { if (win.navigator?.audioSession?.type === 'auto') win.navigator.audioSession.type = 'ambient'; } catch { /* only Safari has it: obey the silent switch, mix with the player's music */ } try { ctx = context || new C({ latencyHint: 'interactive' }); if (!context) ctx.addEventListener?.('statechange', changed); if (context || loops && !win.setTimeout) N = build(ctx); else if (loops) win.setTimeout(late, 20); /* in a picture of its own */ else { waiting.add(late); if (!soon) prepareSoon(); } } catch (e) { console.warn('no sound', e?.message); drop(); return false; } fade(); }
      if (ctx.state === 'running') woke = 0; else woke ||= now; wake(); return true;
    },
    update(dt, s) {
      // After leaving, wait for an actual foreground frame. A paused ride
      // reports no wind, speed or wave, even if spray is still on screen.
      if (inactive()) { if (ctx && !fresh) activity(); return; }
      if (muted) return;
      if (fresh && loops && (s?.wind || s?.speed || s?.wave?.height)) { fresh = false; late(); }
      if (!N || !alive()) return; dt = num(dt, 0, 0.25); clock += dt; age += dt; { const w = s?.wave || {}; wave = { H: num(w.height, 0, 30), D: num(w.dist, 0, 3000, 400), B: breakOf(s?.place) }; } /* the lip that falls in this very frame must know where */ if (age < 0.045 && (context || Math.abs(ctx.currentTime - told) < 0.045)) return; /* by the player's own clock too: in slow motion the ride's stands nearly still, and told twice a second the loudness goes in stairs */ told = ctx.currentTime; const dts = Math.min(Math.max(age, 1e-4), 0.25); age = 0; if (!context) N.ahead(wave.B);
      // Between air and water it takes a moment: the world goes dull in about a quarter of a second and opens again a little slower. The view crosses the surface in single frames; the ear does not.
      const wet = num(s?.under, 0, 1); dip += (wet - dip) * (1 - Math.exp(-dts / (wet > dip ? 0.09 : 0.15))); sank += dts; if (s?.held && wet > 0.9) { if (sank > 5) N.knock('engulf', num(sank / 8, 0.6, 1)); sank = 0; /* the view may look down on the white water for some 3 s while he stays below: that is no new going under */ const near = num(s.held.near, 0, 1); /* wave after wave goes over him, as long as there is white water near */ if (near > 0.45 && (over -= dts) < 0) { over = 2.6 + 3.2 * chance(); N.knock('roll', 0.35 + 0.65 * near * (0.6 + 0.4 * chance()), 0, 0.5 * (chance() - 0.5)); } if (near < 0.2) over = Math.min(over, 0.1); } else over = 0.8;
      const t = ctx.currentTime, w = s?.wave || {}, { H, D, B } = wave, broken = num(w.breaking, 0, 1), still = H < 0.05 && !(s?.wind > 0); // paused: no wave and no wind either
      // Between two waves the water beside him is flat, but the break goes on roaring farther along. So it is remembered how big the sea is, and when that, heard from AFAR, is louder than what is near, that is what he hears.
      sea = still || s.only /* nothing else is near: the title */ ? 0 : Math.max(broken > 0.5 && D < 120 ? H : H > 0.6 ? 0.6 + 0.6 * H /* before his own wave breaks others of its kind do, somewhere along the shore: a break is never silent */ : 0, sea * Math.exp(-dts / 45)); const away = strike(sea, AFAR) > strike(H, D) * (0.03 + 0.97 * broken ** 1.3), damp = Math.abs(dip - wet) >= 0.01;
      levels(!away && !damp ? s : { ...s, ...(damp ? { under: dip, held: dip > 0.5 ? s?.held : null } : null), ...(away ? { wave: { height: sea, dist: AFAR, breaking: 1, side: 0.3 * num(w.side, -1, 1, 0) } } : null) }, goal);
      // The foam behind goes on hissing for some seconds after the wave has passed: it comes quickly and dies away slowly. A pause (no wave at all) ends it at once.
      if (still) { foam = thick = grown = curtain = 0; N.uncry(); } else { grown += ((num(w.breaking, 0, 1) > 0.5 ? 1 : 0) - grown) * dts / 0.9; const up = 0.12 + 0.88 * grown; if (broken > 0.5 && !away) { goal.body *= up; goal.rumble *= up; goal.wash *= up; } /* first it lands, then the roar grows */  foam += (goal.wash - foam) * dts / (goal.wash > foam ? 0.4 : 6); thick += (goal.body - thick) * dts / (goal.body > thick ? 0.25 : 2.2); goal.wash = Math.max(goal.wash, 0.8 * foam); goal.body = Math.max(goal.body, 0.7 * thick); }
      // The lip on its way down: it tears, and what comes off it rains on the water before it lands itself. A hiss that swells and opens until the blow, which covers it. How the highs of a wave go at the blow, 6 dB up where the lows go 12: docs/SOUND.md. How loud it is: by judgement
      if (!still) { curtain = Math.max(num(w.fall, 0, 1) ** 1.5, curtain * Math.exp(-dts / 0.3)); if (curtain > 0.01) { const k = curtain * strike(H, D) * (1 - 0.9 * dip); goal.wash = Math.max(goal.wash, 0.75 * B.hiss * k); goal.body = Math.max(goal.body, 0.45 * k); goal.washHz = Math.max(goal.washHz, mix(900, 2400, curtain) * Math.exp(-D / 300)); } }
      // While it peels, piece after piece lands, never in step; and far out, at the places of giants, others break
      // Beside him the roar is so near that it covers them. So after two to four of them comes a big one, the lip right behind him, and just before it the roar draws breath for half a second: a gap, not more loudness, for there is no room above
      const beside = H > 0.6 && broken > 0.5 && D < Math.max(14, 2.5 * H) && !away; if (!beside) breath = false; ebb += ((breath ? 1 : 0) - ebb) * (1 - Math.exp(-dts / 0.14)); if (ebb > 0.01) { const k = 1 - 0.4 * ebb; goal.body *= k; goal.rumble *= k; goal.wash *= k; }
      if (breath && (next -= dts) < 0) { breath = false; small = 0; next = B.every * Math.sqrt(H / 4) * (0.7 + 0.8 * chance()); { const from = Math.max(D, 2 * H); N.crash(B.crash, Math.min(mix(1.7, 1.1, ease(5, 11, H)), B.crash === 'thunder' ? mix(1.1, 1.4, ease(3, 9, H)) : 9) /* thunder has more weight in it: under some 7 m it stood 6 to 9 dB over the roar */ * B.hit * strike(H, from), H, from, true); } /* a lip of a tall wave comes down well in front of the white water he is near to */ }
      else if (!breath && beside && next - dts < 0 && small >= 2 && (small >= 4 || chance() < 0.4)) { breath = true; next = 0.5; }
      else if (H > 0.6 && num(w.breaking, 0, 1) > 0.5 && !breath && (next -= dts) < 0) { small++; next = B.every * Math.sqrt(H / 4) * (0.35 + 1.3 * chance()); N.crash(B.crash, B.hit * strike(H, D) * (0.3 + 0.6 * chance() ** 2), H * 0.8, D + 6 * chance() * Math.sqrt(H)); }
      if (H > 3 && B.far && (far -= dts) < 0) { far = B.far * (0.5 + chance()); N.crash('thunder', 0.05 + 0.07 * chance(), 14, 500 + 400 * chance(), false, 0.8); }
      // What the rail threw up comes down half a second later; and a wing that is pumped or hit by a gust draws through the air
      const threw = goal.hiss > 0 && num(s?.under, 0, 1) < 0.5 ? num(s?.carve, 0, 1) * Math.min(1, num(s?.speed, 0, 30) / 9) : 0; if (threw > 0.12 && (shed -= dts) < 0) { shed = 0.3 + 0.35 * chance(); N.knock('rain', Math.min(1, threw * (0.6 + 0.5 * chance())), 0.35 + 0.2 * chance()); }
      // A foil that comes down: the hull slaps onto the water, the faster it sank the harder. It must have flown before, so that skimming is no drum
      { const y = num(s?.height, -2, 3), rides = (s?.kind === 'wing' || s?.kind === 'surffoil') && num(s?.speed, 0, 30) > 1 && wet < 0.5; sink = Math.max(sink * Math.exp(-dts / 0.25), (hung - y) / dts); hung = y; if (!rides) { flew = false; sink = 0; } else if (y > 0.12) flew = true; else if (y < 0.03 && flew) { flew = false; N.knock('slap', num(0.32 + 0.4 * sink, 0.32, 0.9)); } }
      const pull = num(s?.pull, 0, 1500); if (held < 1) held = pull; /* he takes the wing up: no pump */ const more = pull - held; held += more * (1 - Math.exp(-dts / 0.35)); drew -= dts; if (more > 45 && drew < 0) { drew = 0.45; N.knock('swish', Math.min(1, more / 260)); }
      const swell = 1 + 0.2 * Math.sin(clock * 0.9) + 0.13 * Math.sin(clock * 2.3 + 1), puff = 1 + 0.22 * Math.sin(clock * 1.7 + 2) + 0.14 * Math.sin(clock * 4.1); goal.rumble *= swell; goal.body *= swell; goal.wind *= puff; // neither surf nor wind is ever steady
      { let near = null; for (const k in skis) { const m = skis[k]; if (m && t - m.t > 0.3) skis[k] = null; else if (m && !(near?.d <= m.d)) near = m; } /* one ski at a time, the nearest; one that is not told of any more is gone */ if (near !== motor && (!near || !motor || near.who !== motor.who)) rider = near && new (OTHERS[near.who]?.of || Ski)(); motor = near; if (near && OTHERS[near.who]) otherLoops(near.who, !!context, undefined, near.speed); N.motor(near && rider.step(dts, near)); }
      slowed(num(s?.pace, 0.05, 1, 1) * shown, slow); if (slow.open < 1) { for (const k of DULLER) goal[k] *= slow.open; for (const k of LOWER) goal[k] *= slow.pitch; } if (Math.abs(N.pitch - slow.pitch) > 0.002) { N.pitch = slow.pitch; N.deeper(t); }
      N.turn(t); const send = (k, v, tau, near) => { if (sent[k] !== undefined && Math.abs(v - sent[k]) <= near) return; sent[k] = v; N.params[k]?.setTargetAtTime(v, t, tau); };
      for (const k of GAINS) send(k, goal[k], 0.06, 0.01 * goal[k] + 1e-6); for (const k of PITCHES) send(k, goal[k], 0.08, 0.01 * goal[k]); send('pan', goal.pan, 0.1, 0.01); N.tune.step(s?.buds > 0 && !(s?.under > 0.5));
    },
    event(name, strength = 1, side = 0) { if (!N || silent() || !(SHOTS[name] || HAND[name] || name === 'bury') || (!context && ctx.state !== 'running')) return false; const t = ctx.currentTime, k = name === 'heart' ? 0.8 * (num(strength, 0, 1, 1) - 0.2) : num(strength, 0, 1, 1) * (CLOSE.has(name) && sent.topHz > 2000 ? 1 + ease(0.06, 0.2, (sent.wash || 0) + (sent.hiss || 0)) : 1); if (k < 0.01 || t - (last[name] ?? -9) < (name === 'bury' ? 3 : 0.08)) return false; /* a wave lands on him once: the picture may say so again and again while he lies under it */ last[name] = t; if (name === 'lip' && wave?.H > 0.05) { next = 0.6 * wave.B.every; const from = Math.max(wave.D, 2 * wave.H); /* the first one, the moment of the ride: stronger than those that follow, but of a tall wave no nearer than it can come down */ N.crash(wave.B.crash, (wave.B.crash === 'thunder' ? 1.45 : 1.9) * wave.B.hit * strike(wave.H, from), wave.H, from, true); return true; } if (name === 'bury') { const B = wave?.B || breakOf(''), H = Math.max(wave?.H || 0, 1.5 + 8.5 * k); next = 1.5; N.room(0.8 * k); N.crash(B.crash, 2.2 * (0.35 + 0.65 * k), H, 30, true); N.knock('burst', k, 0.12); return true; } /* the wave lands on him, seen and heard from some 30 m in front */
      if (name === 'word' || name === 'good') N.room(k); if (HAND[name]) return N.knock(HAND[name], k, 0, 0.7 * num(side, -1, 1, 0)); N.shot(name, k); return true; },
    // How fast a replay runs, 1 is normal. How fast time ran in the ride itself is told with its state, s.pace: heard.js writes it down, so replay and film sound as he heard it. Both together count.
    pace(p) { shown = num(p, 0.05, 1, 1); },
    bubble(hz, strength = 1) { if (!N || silent() || (!context && ctx.state !== 'running')) return false; N.bubble(num(hz, 80, 4000, 500), num(strength, 0, 1, 1)); return true; },
    // A toy of src/play/mischief.js: kind, strength 0 to 1, side -1 (left) to 1, far: metres from him. A kind that has no sound is silent.
    toy(kind, strength = 1, side = 0, far = 0) { const k = num(strength, 0, 1, 1), m = num(far, 0, 2000, 0); return !!N && !silent() && Object.hasOwn(TOYS, kind) && k >= 0.03 && k * near(m) >= 0.01 && (!!context || ctx.state === 'running') && N.toy(kind, k, num(side, -1, 1, 0) * 0.7, m); },
    // A jet ski, each frame while it is there: { d: m to the ear, side: -1 to 1, speed: m/s, gas: 0 to 1 }, and null when it is gone. who: whose ski it is. It is heard with the next update.
    motor(m, who = 'toy') { const old = skis[who]; if (m && old && N && !silent() && m.hits > old.hits) { const d = num(m.d, 0, 2000, 50), k = (num(m.hit, 0, 9.5) / 9.5) ** 0.5 * ease(0.5, 2, num(m.hit, 0, 9.5)) * 14 / (14 + d); /* small ones come by twos and threes: they sink into the noise of the hull */ /* so big a thing carries farther than a small one */ if (k > 0.02) N.knock('hull', k, d / 340, 0.7 * num(m.side, -1, 1, 0)); } /* it has come down on the water. hits: how often so far, hit: how fast, m/s */ skis[who] = m && N && (!!context || ctx.state === 'running') ? Object.assign(old || {}, { who, train: m.train, d: num(m.d, 0, 2000, 50), side: num(m.side, -1, 1, 0), speed: num(m.speed, 0, 40), gas: who === 'boat' && !(m.gas >= 0) ? NaN : num(m.gas, 0, 1), air: num(m.air, 0, 60), rpm: num(m.rpm, 0, 9000), watts: num(m.watts, 0, 20000), wet: num(m.wet, 0, 1, 1), load: num(m.load, 0.4, who === 'train' ? 5000 : 2, 1.2), hits: num(m.hits, 0, 1e6), t: ctx.currentTime }) : null; },
    // Somebody on the water calls: see src/life/voices.js.
    call(name, o) { return PLAYED.calls && !!N && !silent() && !!CALLS[name] && (!!context || ctx.state === 'running') && N.call(name, o); },
    // An animal calls: see src/life/cries.js. kind: of takes.js. soon: only fetch it. While its recording is on the way it stays silent.
    cry(kind, o) { if (!N || silent() || !Object.hasOwn(TAKES, kind) || (!context && ctx.state !== 'running')) return false; const b = take(kind); return !!b && !o?.soon && N.cry(b, kind, { d: num(o?.d, 0, 2000, 60), side: num(o?.side, -1, 1, 0), pick: Math.floor(num(o?.pick, 0, 1e6)), rate: num(o?.rate, 0.8, 1.25, 1) }); },
    mute(on = !muted) { muted = !!on; try { store()?.setItem(MUTED, muted ? '1' : '0'); } catch { /* not remembered */ } if (!muted) sound.unlock(); else if (!N) stop(); fade(); return muted; }, // turning it on is a touch too
    dispose() { gone = true; waiting.delete(late); win.clearInterval?.(guard); win.clearTimeout?.(asleep); for (const [o, name, f] of SIGNS) o?.removeEventListener?.(name, f, f === press); drop(); }
  };
  return sound;
}
