// Every sound of the game, made in code from two short loops of noise and two sines. No recordings. docs/SOUND.md has the numbers.
//   const sound = createSound(); addEventListener('pointerup', sound.unlock);     // nothing exists and nothing plays before a touch
//   each frame: sound.update(dt, { speed, wind, height, kind, wave: { height, dist, breaking, side }, inTube, under, spray });   now and then: sound.event('lip', 0.8);
// levels() is the whole mapping from the state of the ride to loudness and pitch, as one pure function.
import { CALLS, call } from '../life/voices.js';
const num = (x, a, b, or = a) => Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : or, mix = (a, b, f) => a + (b - a) * f, ease = (a, b, x) => { x = num((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, amp = dB => 10 ** (dB / 20);
// Silent since 22.2: they sounded wrong. The people's calls were a buzz through two resonances and came out as groans, a bubble was a bare rising beep, the foil's hum two beeps. Until something better is made they are not played.
const PLAYED = { calls: false, bubbles: false, hum: false };
export const EVENTS = ['slap', 'takeoff', 'land', 'lip', 'spit', 'fall', 'surface', 'whitecap', 'word', 'good', 'heart', 'gasp'], MUTED = 'wave-sound-muted';
const BIG = 15; // metres of face at which the wave is as loud as it gets: Nazare and Mavericks on a big day

// State in, targets out: linear gains and Hz. Finite and bounded whatever comes in.
export function levels(s = {}, out = {}) {
  const w = s.wave || {}, H = num(w.height, 0, 30), d = num(w.dist, 0, 3000, 400), b = num(w.breaking, 0, 1), U = num(s.speed, 0, 30), V = num(s.wind, 0, 40), y = num(s.height, -2, 3), tube = num(s.inTube, 0, 1), under = num(s.under, 0, 1), spray = num(s.spray, 0, 1), carve = num(s.carve, 0, 1), foil = s.kind === 'surffoil' || s.kind === 'wing';
  // The wave. 20 dB from 1 m to 15 m (a choice for small speakers, not a measurement), 13 dB for ten times the distance. Unbroken it is all but silent.
  const size = num(Math.log(Math.max(H, 0.3)) / Math.log(BIG), 0, 1), loud = H > 0.05 ? amp(17 * Math.log10(Math.min(H, 20) / BIG) - 13 * Math.log10(Math.hypot(d, 10) / 22)) * (0.03 + 0.97 * b ** 1.3) : 0, far = Math.exp(-d / 300);
  out.rumble = loud * mix(0.3, 0.75, size); out.rumbleHz = mix(190, 78, size); // the bigger, the deeper
  out.body = loud * mix(0.7, 3.2, size); out.bodyHz = mix(560, 250, size); // the part a phone's small speaker can still play
  out.wash = loud * mix(0.5, 0.3, size) * (0.15 + 0.85 * far); out.washHz = mix(900, 2300, far); // distance takes the highs first
  out.pan = num(w.side, -1, 1, 0) * 0.7 * (1 - 0.6 * tube);
  // The board. On the water it hisses; a foil that lifts off falls quiet and hums.
  const wet = foil ? 1 - ease(0.02, 0.12, y) : y > 0.25 ? 0 : 1, air = 1 - under, fast = (U / 12) ** 1.5; out.hiss = air * (0.16 * Math.min(fast, 2.2) * wet + (foil ? 0.004 * Math.min(fast, 2) * (1 - wet) : 0) + 0.12 * spray + 0.42 * carve * wet * Math.min(1, U / 9)); out.hissHz = 700 + 70 * U - 260 * carve; // a rail that throws water tears at it: louder with the flow of water, and fuller
  out.hum = air * (foil ? 0.007 * (1 - wet) * ease(2.5, 7, U) * num(U / 8, 0.6, 1.8) ** 0.8 * mix(1, 0.5, num(s.steady, 0, 1)) : 0); out.humHz = 170 + 21 * U; // louder and higher with speed, 6 dB softer once he has flown steadily for a while; its two tones lie high enough for a phone's speaker
  // Wind in the ears: 46 dB for ten times the wind (measured at ears: 45 to 50)
  out.wind = air * (1 - 0.65 * tube) * 0.42 * (Math.min(V, 26) / 20) ** 2.3; out.windHz = 170 + 17 * V;
  out.tube = 0.75 * tube * air; out.closeHz = mix(15000, 1300, tube ** 0.7); // inside: the open highs go, a short hollow echo comes
  out.topHz = 16000 * (260 / 16000) ** ease(0, 1, under); out.deep = 0.2 * under; out.wave = mix(1, 0.7, under); // under water only the lows are left
  // Held down, s.held: { deep m, churn, near }: the deeper, the duller; the water that tears at him close to his ears; the next wave comes as a rumble through the water, from all sides
  const h = under > 0.5 && s.held, m = h ? num(h.deep, 0, 12) : 0, churn = h ? num(h.churn, 0, 1) : 0, near = h ? num(h.near, 0, 1) : 0; if (h) { out.topHz *= mix(1.25, 0.6, ease(0.5, 6, m)); out.wave *= mix(1, 0.45, ease(0.5, 6, m)); out.deep += 0.5 * near; out.pan *= 0.2; } out.churn = 0.55 * churn; out.churnHz = 160 + 240 * churn;
  return out;
}
export const GAINS = ['rumble', 'body', 'wash', 'hiss', 'hum', 'wind', 'tube', 'deep', 'wave', 'churn'], PITCHES = ['rumbleHz', 'bodyHz', 'washHz', 'hissHz', 'humHz', 'windHz', 'closeHz', 'topHz', 'churnHz'];

// One-off sounds: layers of [noise, filter, Hz from, Hz to, Q, rise s, fall s, peak]
const SHOTS = {
  slap: [['white', 'bandpass', 1100, 520, 0.8, 0.002, 0.07, 1.5], ['red', 'lowpass', 300, 130, 0.8, 0.003, 0.09, 0.8]], // the bottom on a bump
  takeoff: [['white', 'bandpass', 350, 1300, 0.7, 0.22, 0.6, 1.7]],
  land: [['red', 'lowpass', 190, 60, 0.8, 0.006, 0.3, 1.5], ['white', 'bandpass', 1500, 700, 0.6, 0.004, 0.3, 3.8]],
  lip: [['red', 'lowpass', 340, 70, 0.7, 0.012, 1.3, 2.2], ['white', 'bandpass', 1200, 450, 0.5, 0.02, 1.2, 3]],
  spit: [['white', 'bandpass', 600, 2400, 0.5, 0.05, 1.1, 1.8], ['red', 'lowpass', 420, 160, 0.7, 0.03, 0.7, 0.8]],
  fall: [['red', 'lowpass', 260, 70, 0.7, 0.01, 0.6, 1.6], ['white', 'bandpass', 900, 280, 0.5, 0.012, 0.9, 2.1]],
  surface: [['white', 'bandpass', 600, 2400, 0.6, 0.03, 0.5, 0.7]],
  whitecap: [['white', 'bandpass', 1500, 800, 0.5, 0.09, 0.8, 0.45]],
  heart: [['red', 'lowpass', 130, 62, 1.2, 0.012, 0.13, 2.4]], // from within: a dull knock, high enough for a phone
  gasp: [['white', 'bandpass', 700, 1900, 0.9, 0.32, 0.22, 1.1], ['white', 'highpass', 2600, 3400, 0.5, 0.3, 0.18, 0.25]], // the first air
  // the word after a fall: a deep soft blow, then the air going out of the picture; after a good end only a breath
  word: [['red', 'lowpass', 150, 42, 1.1, 0.014, 1.5, 2.0], ['red', 'bandpass', 330, 120, 0.8, 0.01, 0.7, 1.1], ['white', 'bandpass', 520, 170, 0.6, 0.12, 1.3, 0.5]],
  good: [['white', 'bandpass', 420, 1500, 0.8, 0.16, 0.8, 1.35], ['red', 'lowpass', 120, 190, 0.9, 0.05, 0.6, 1.2]]
};
export function noise(n, red, rate, seed = 7) { // a loop without a seam: its end is blended into its beginning
  const f = Math.floor(n / 8), x = new Float32Array(n + f), leak = Math.exp(-2 * Math.PI * 35 / rate); let q = seed, low = 0, sum = 0; for (let i = -2000; i < x.length; i++) { q = q * 16807 % 2147483647; const w = q / 1073741823.5 - 1; low = low * leak + w; if (i >= 0) x[i] = red ? low : w; }
  for (let i = 0; i < f; i++) { const a = i / f * Math.PI / 2; x[i] = x[i] * Math.sin(a) + x[n + i] * Math.cos(a); } const y = x.subarray(0, n); for (const v of y) sum += v * v; const k = 0.25 / Math.sqrt(sum / n); for (let i = 0; i < n; i++) y[i] = Math.max(-1, Math.min(1, y[i] * k)); return y;
}
export const limit = x => { const a = Math.abs(x), k = 0.6; return a <= k ? x : Math.sign(x) * (k + 0.34 * Math.tanh((a - k) / 0.34)); }; // untouched up to -4.4 dBFS, never past 0.94

// The two loops, made while the page loads: at the first touch they would hold up the picture.
const RATE = 48000; let loops = null; export const prepare = () => loops ||= [noise(Math.round(RATE * 3.1), false, RATE), noise(Math.round(RATE * 7.3), true, RATE, 11)];
function build(ctx) {
  const N = {}, gain = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g; }, filter = (type, f, Q = 0.7) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = Q; return x; }, chain = (...a) => { a.reduce((p, q) => (p.connect(q), q)); return a[a.length - 1]; };
  const wave = n => { const b = ctx.createBuffer(1, n.length, RATE); b.copyToChannel(n, 0); return b; }, [white, red] = prepare().map(wave), started = [];
  const loop = (buffer, rate) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate; s.start(); started.push(s); return s; }, sine = f => { const o = ctx.createOscillator(); o.frequency.value = f; o.start(); started.push(o); return o; };
  const w = loop(white, 1), r = loop(red, 1), r2 = loop(red, 0.83), P = N.params = {}, voice = (name, src, type, f, Q) => { const x = filter(type, f, Q), g = gain(); chain(src, x, g); P[name] = g.gain; P[name + 'Hz'] = x.frequency; return g; };
  const out = N.out = gain(0), shape = ctx.createWaveShaper(), curve = new Float32Array(4097), top = filter('lowpass', 16000), half = gain(0.25), floor = filter('highpass', 32, 0.7); for (let i = 0; i < 4097; i++) curve[i] = limit((i / 2048 - 1) * 4); shape.curve = curve; P.topHz = top.frequency; const bus = N.bus = gain(1), hits = gain(1); hits.connect(floor); chain(bus, floor, top, half, shape, out, ctx.destination);
  const waves = gain(1); P.wave = waves.gain; for (const g of [voice('rumble', r, 'lowpass', 120, 0.9), voice('body', r, 'bandpass', 400, 0.6), voice('wash', w, 'bandpass', 1800, 0.45)]) g.connect(waves);
  const close = filter('lowpass', 15000, 0.5), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1); P.closeHz = close.frequency; P.pan = pan.pan; chain(waves, close, pan, bus);
  const send = gain(), hollow = filter('bandpass', 300, 0.8), a = ctx.createDelay(0.1), back = gain(0.55); a.delayTime.value = 0.019; P.tube = send.gain; chain(waves, send, hollow, a, bus); chain(a, back, a); // a pipe some metres wide
  voice('hiss', w, 'highpass', 1200, 0.5).connect(bus); voice('wind', r2, 'bandpass', 300, 0.5).connect(bus); voice('deep', r2, 'lowpass', 110, 0.8).connect(bus); voice('churn', r, 'bandpass', 250, 0.6).connect(half);
  const hum = gain(), h1 = sine(200), h2 = sine(302), soft = gain(0.35); chain(h1, hum, bus); chain(h2, soft, hum); P.hum = hum.gain; P.humHz = { setTargetAtTime(v, t, k) { h1.frequency.setTargetAtTime(v, t, k); h2.frequency.setTargetAtTime(v * 1.51, t, k); } };
  N.voices = 0; N.shot = (name, strength) => { const now = ctx.currentTime, d = bus.gain; if (name !== 'slap' && name !== 'heart') { d.cancelScheduledValues(now); d.setTargetAtTime(1 - 0.5 * strength, now, 0.025); d.setTargetAtTime(1, now + 0.3, 0.2); } /* the steady sounds make room for a moment */ for (const [src, type, f0, f1, Q, up, down, peak] of SHOTS[name]) { if (N.voices >= 8) return; const s = ctx.createBufferSource(), x = filter(type, f0, Q), g = gain(), t = ctx.currentTime, end = t + up + down; s.buffer = src === 'red' ? red : white; s.loop = true; x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(f1, end); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak * strength, t + up); g.gain.setTargetAtTime(0, t + up, down / 7); chain(s, x, g, hits); N.voices++; s.onended = () => { N.voices--; g.disconnect(); }; s.start(t, (t * 1.7) % 3); s.stop(end); } };
  // One bubble: it rings at its own note, a little higher as it lets go, and is quiet at once. Close to his ears, so nothing dulls it.
  N.bubble = (hz, k) => { if (N.voices >= 7) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = gain(0), T = 0.05 + 14 / hz; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * 1.25, t + T); g.gain.linearRampToValueAtTime(0.16 * k, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, T / 5); chain(o, g, half); N.voices++; o.onended = () => { N.voices--; g.disconnect(); }; o.start(t); o.stop(t + T); };
  N.call = (name, o) => { if (N.voices >= 7) return false; N.voices++; call(ctx, hits, white, name, o, () => { N.voices--; }); return true; };
  N.stop = () => { for (const s of started) try { s.stop(); } catch { /* already stopped */ } bus.disconnect(); hits.disconnect(); out.disconnect(); }; return N;
}

export function createSound({ win = globalThis, doc = win.document, storage, context } = {}) {
  let ctx = null, N = null, gone = false, asleep = 0, age = 1, clock = 0, woke = 0; let aloft = 0, pace = 0; const goal = {}, sent = {}, last = {}, store = () => { try { return storage ?? win.localStorage; } catch { return null; } };
  let muted = false; try { muted = store()?.getItem(MUTED) === '1'; } catch { /* private window: not remembered */ }
  const hidden = () => !!doc?.hidden, silent = () => muted || hidden(), rest = () => { win.clearTimeout?.(asleep); if (ctx && !context) asleep = win.setTimeout(() => { if (silent()) ctx?.suspend().catch(() => {}); }, 250); };
  const fade = () => { if (!N) return; N.out.gain.setTargetAtTime(silent() ? 0 : 1, ctx.currentTime, silent() ? 0.03 : 0.12); if (silent()) rest(); };
  const wake = () => { if (!ctx || silent() || context) return; win.clearTimeout?.(asleep); if (ctx.state !== 'running') Promise.resolve(ctx.resume()).then(() => { if (ctx?.state === 'running') woke = 0; }).catch(() => {}); };
  const drop = () => { N?.stop(); N = null; const c = ctx; ctx = null; if (c && !context) Promise.resolve(c.close?.()).catch(() => {}); for (const k in sent) delete sent[k]; age = 1; };
  const seen = () => { wake(); fade(); }; doc?.addEventListener?.('visibilitychange', seen); win.addEventListener?.('pagehide', rest);
  const sound = {
    get muted() { return muted; }, get running() { return !!ctx && (!!context || ctx.state === 'running') && !silent(); }, get context() { return ctx; }, get hum() { return goal.hum || 0; },
    // Call it on every touch: the first makes the sound, later ones wake it after a call or a locked screen. iOS sometimes leaves a context that will not wake; then the next touch makes a new one.
    unlock() {
      if (gone || muted) return false; const now = Date.now(); if (ctx && !context && ctx.state !== 'running' && woke && now - woke > 1500) drop();
      if (!ctx) { const C = win.AudioContext || win.webkitAudioContext; if (!C && !context) return false; try { if (win.navigator?.audioSession?.type === 'auto') win.navigator.audioSession.type = 'ambient'; } catch { /* only Safari has it: obey the silent switch, mix with the player's music */ } try { ctx = context || new C({ latencyHint: 'interactive' }); N = build(ctx); } catch { ctx = N = null; return false; } fade(); }
      if (ctx.state === 'running') woke = 0; else woke ||= now; wake(); return true;
    },
    update(dt, s) {
      if (!N || silent()) return; dt = num(dt, 0, 0.25); clock += dt; age += dt; const U = num(s?.speed, 0, 30); pace += (U - pace) * (1 - Math.exp(-dt / 2)); aloft = num(aloft + (goal.hum > 0 && Math.abs(U - pace) < 1.2 ? dt : -4 * dt), 0, 12); /* s of steady flight; a change of speed or a touch brings the hum back */ if (age < 0.045) return; age = 0; levels({ ...s, steady: ease(8, 12, aloft) }, goal); const t = ctx.currentTime;
      const swell = 1 + 0.2 * Math.sin(clock * 0.9) + 0.13 * Math.sin(clock * 2.3 + 1), puff = 1 + 0.22 * Math.sin(clock * 1.7 + 2) + 0.14 * Math.sin(clock * 4.1); goal.rumble *= swell; goal.body *= swell; goal.wind *= puff; // neither surf nor wind is ever steady
      const send = (k, v, tau, near) => { if (sent[k] !== undefined && Math.abs(v - sent[k]) <= near) return; sent[k] = v; N.params[k]?.setTargetAtTime(v, t, tau); };
      for (const k of GAINS) send(k, k === 'hum' && !PLAYED.hum ? 0 : goal[k], 0.06, 0.01 * goal[k] + 1e-6); for (const k of PITCHES) send(k, goal[k], 0.08, 0.01 * goal[k]); send('pan', goal.pan, 0.1, 0.01);
    },
    event(name, strength = 1) { if (!N || silent() || !SHOTS[name] || (!context && ctx.state !== 'running')) return false; const t = ctx.currentTime, k = num(strength, 0, 1, 1); if (k < 0.01 || t - (last[name] ?? -1) < 0.08) return false; last[name] = t; N.shot(name, k); return true; },
    bubble(hz, strength = 1) { if (!PLAYED.bubbles) return false; if (!N || silent() || (!context && ctx.state !== 'running')) return false; N.bubble(num(hz, 80, 4000, 500), num(strength, 0, 1, 1)); return true; },
    // Somebody on the water calls: see src/life/voices.js.
    call(name, o) { return PLAYED.calls && !!N && !silent() && !!CALLS[name] && (!!context || ctx.state === 'running') && N.call(name, o); },
    mute(on = !muted) { muted = !!on; try { store()?.setItem(MUTED, muted ? '1' : '0'); } catch { /* not remembered */ } if (!muted) sound.unlock(); fade(); return muted; }, // turning it on is a touch too
    dispose() { gone = true; win.clearTimeout?.(asleep); doc?.removeEventListener?.('visibilitychange', seen); win.removeEventListener?.('pagehide', rest); drop(); }
  };
  return sound;
}
