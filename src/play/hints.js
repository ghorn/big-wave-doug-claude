// Hints on the first rides: what the thumb does, one short line at a time, at most three. A line comes when it matters and goes as soon as the player has done it, and does not come back.
// It only reads. The words are those of the control schemes (src/input/lessons.js), so they stay true to them. Its look is in hints.css, which the page links.
//   const hints = createHints(parent, { store, tell });     store: like localStorage, which it is when left out. tell: a line in the words for this rider
//   hints.ride(kind, scheme, { assist, dir, swap, rise, gas })     when a ride begins. dir: the open side, +1 the rider's right as he faces the beach, -1 his left (field.owner(x, z, t).w.dir), 0 on open water. None at Expert
//   hints.frame(t, intent, info)      each frame of the ride. intent: what the player asks. info, all optional: mode ('stand' or it waits; the wing also at 'kneel'), heading (0 to the beach, + to the right), height (metres above the water)
//   Which way on a wave is a line of its own, with an arrow: only while he goes the wrong way for more than a moment and does not lean the right way, and gone as soon as he does. It comes on every ride, for the side changes
//   info.asked: what the thumbs ask before the help makes something else of it (controls.asked): with full help the board may turn the other way for a moment, and the player is not to blame. now: say the way at once
//   The first line of every ride on a wave is the way, with the arrow, also when he already goes there: nobody is told after Again otherwise. It goes when he leans that way, or by itself
//   How to get into the tube is a line of its own too, on a surfboard, from the second wave on: only if info.lip is given (metres along the wave from where it breaks to him), while that is far behind him. It is learned when he has turned back toward it while it was far and run from it when it was close, in one ride
//   info.pumps, info.beat, info.keys: input.pumps and input.beat, for the line about pumping the wing in light wind, and whether keys are used
//   info.down: on the wing, the heading the wind blows to. With it and full help comes the line about turning round, once he has flown for a while: the thumb goes that way twice (ROUND in src/input/fit.js), and the arrow shows the side
//   soft: a gentle break (easy in src/breaks.js). There the white water gains on him all the way, so the line about the way asks him to hold the thumb there, comes back while he rests it, and goes for good once he has held it for HOLD.learned in one go, or after RIDES rides. The line about the tube, which sends him back toward the lip, does not come there
//   deep: he starts deep on a hollow wave, for the tube. There the first line asks him to wait until the lip is close, and the way is said only then: whoever runs along the wave at once leaves the tube behind him
//   info.lip near or info.speed falling, on a wave: no lesson then, and one that is up goes and comes again later. Under a near lip the way is said, to whoever does not already ask for it
//   hints.end()                       the ride is over
//   hints.on = false / true           off for good, for the options; and on again, from the start. A tap on a hint sends only that line away, for this ride; one sent away twice stays away
import { SCHEMES } from '../input/schemes.js'; import { lines, pumpLine } from '../input/lessons.js';
const KEEP = 'wave-lab:hints', FIRST = 0.3, READ = 0.5, LAST = 6, TICK = 0.6, RIDES = 4, WRONG = 0.6, AGAIN = 2.5, STAY = 4, PAUSE = { stroke: 3, stroke2: 3, turns: 1.2 }, wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); // seconds: until the first; before doing it counts, for it must be read; the longest a line stays; the tick; and how many rides a line is tried in
const PUMP = { from: 5, stay: 12, does: 1.2, learned: 3 }; // s he floats and pulls in vain before the line about pumping comes; s it stays; s of strokes that count as done; and in how many rides, until it stays away
const GYBE = { flies: 12, off: 0.5, stay: 9, learned: 2 }; // s he has flown before the line about turning round comes; rad from downwind beyond which he is on one side; the longest it stays; and in how many rides he turned with it, until it stays away
const HOLD = { shown: 4, stay: 9, learned: 6 }; // on a gentle break, s: how long the thumb must be held before the line goes; the longest it stays if he does not; and held in one go, he knows it
const TUBE = { words: 'Lip far behind? Turn back toward it. Close? Run', far: 15, near: 6, wait: 0.5, from: 2 }; // metres; seconds it is far before the line comes; from which wave on
const SLOWS = { share: 0.85, over: 2, floor: 1 }, WAITS = n => !['stroke', 'stroke2', 'power', 'pull'].includes(n); // on a wave, no lesson while the lip is near or he does less than this share of his mean speed over the last seconds; those about speed itself come all the same
const held = (m, on, dt, s) => (m.t = on ? (m.t || 0) + dt : 0) >= s, span = (m, x, d) => { m.lo = Math.min(m.lo ?? x, x); m.hi = Math.max(m.hi ?? x, x); return m.hi - m.lo > d; };
// Has he done it? The intent is what the player asks, but on the ride src/input/fit.js cuts it to what the rider can stand on, at low speed to a ninth, so small moves count, and changes rather than heights.
const DONE = {
  lean: (m, i, s, dt) => held(m, s.asked ? Math.abs(s.asked.roll) > 0.15 : Math.abs(i.roll) > 0.035, dt, 0.25), look: (m, i, s, dt) => { if (i.look === null) { m.t = 0; return false; } const d = wrap(i.look - s.heading); return held(m, Math.abs(d) > 0.15, dt, 0.25); },
  fore: (m, i, s) => s.asked ? span(m, s.asked.fore, 0.3) : span(m, i.fore, 0.09), height: (m, i, s) => s.asked ? span(m, s.asked.fore, 0.3) : span(m, i.fore, 0.12), crouch: (m, i) => span(m, i.crouch, 0.18), twist: (m, i, s, dt) => held(m, i.twist * i.roll < 0 ? Math.abs(i.twist) > 0.12 : Math.abs(i.twist) > 0.12 + 0.5 * Math.abs(i.roll), dt, 0.25),
  turns: (m, i, g) => { const own = g.asked, x = own ? own.roll : i.roll, a = own ? 0.15 : 0.035, s = x > a ? 1 : x < -a ? -1 : 0; if (s && s !== m.s) { m.s = s; m.n = (m.n || 0) + 1; } return m.n >= 3; },
  stroke: (m, i, s, dt) => { m.age = (m.age || 0) + dt; m.way ||= 1; m.top ??= i.crouch; m.top = m.way > 0 ? Math.max(m.top, i.crouch) : Math.min(m.top, i.crouch); if ((m.top - i.crouch) * m.way > 0.12) { m.n = m.age < 0.8 ? (m.n || 0) + 1 : 0; m.age = 0; m.way = -m.way; m.top = i.crouch; } return m.n >= 4; }, // down and up, twice, each stroke in under 0.8 s
  power: (m, i, s, dt) => { if (m.base === undefined && held(m, i.sheet > 0.2, dt, 0.3)) m.base = i.sheet; return held(m.a ??= {}, i.sheet > 0.6 || i.sheet > m.base + 0.04, dt, 0.4); }, pull: (m, i, s, dt) => held(m, (s.asked ?? i).sheet > 0.6, dt, 0.8), // a thumb that only rests gives up to 0.57, one that pulls 0.62 and more
  brake: (m, i, s, dt) => held(m, i.crouch > 0.7, dt, 0.4), nose: (m, i, s, dt) => held(m, i.fore > 0.2, dt, 0.25), drag: (m, i, s, dt) => held(m, Math.abs(i.twist) > 0.2, dt, 0.4), // for who lies down all the time
  yaw: (m, i, s, dt) => held(m, Math.abs(i.wingYaw) > 0.15, dt, 0.3), tilt: (m, i, s, dt) => held(m, Math.abs(i.wingTilt) > 0.15, dt, 0.3), hip: (m, i) => Math.abs(i.hip) > 0.5, saves: (m, i, s, dt) => held(m, true, dt, 4)
};
DONE.stroke2 = DONE.stroke;

export function createHints(parent, { store, tell = t => t } = {}) {
  const shop = () => { try { return store ?? globalThis.localStorage; } catch { return null; } }, plainO = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  const load = () => { try { const a = plainO(JSON.parse(shop()?.getItem(KEEP))); return { off: a.off === true, done: plainO(a.done), rides: plainO(a.rides) }; } catch { return { off: false, done: {}, rides: {} }; } }, keep = load(), save = () => { try { shop()?.setItem(KEEP, JSON.stringify(keep)); } catch { /* not remembered: they come again next time */ } };
  const box = document.createElement('div'), text = document.createElement('p'), arrow = document.createElement('i'), shut = document.createElement('button'); box.className = 'hint-first'; text.setAttribute('role', 'status'); shut.type = 'button'; shut.setAttribute('aria-label', 'Hide this hint'); shut.textContent = '\u00d7'; arrow.setAttribute('aria-hidden', 'true'); box.append(arrow, text, shut); parent.append(box);
  let key = '', names = [], words = [], done = null, tries = null, tried = [], at = -1, phase = '', since = 0, was = null, m = {}, lastDir = 0, turned = false, first = false, wrong = 0, right = 0, rest = 0, who = 'your thumb', turn = false, soft = false, deep = false, idle = false, tip = null, beat = null, gybe = null; const s = { dir: 0, heading: 0 };
  const look = p => { phase = p; since = 0; box.classList.toggle('on', p === 'show' || p === 'tick'); box.classList.toggle('done', p === 'tick'); };
  const next = () => { at = names.findIndex((n, k) => !done[k] && !tried[k]); m = {}; look(at < 0 ? '' : 'wait'); };
  const lead = () => names[at] === 'lean' || names[at] === 'look', near = () => s.dir && s.lip < TUBE.near, lost = () => s.dir && (s.heading * s.dir < 0.35 || near()), put = side => { box.dataset.side = idle ? 0 : side; box.dataset.name = idle ? 'wait' : side ? 'way' : names[at] || ''; text.replaceChildren(idle ? `Keep ${who} still: let the lip come` : side ? `${turned ? 'Other side now. ' : ''}${soft ? 'Hold' : 'Slide'} ${who} ${side > 0 ? 'right' : 'left'}${soft ? tell(': he runs from the white water') : ''}` : tell(words[at])); if (side && !idle) turned = false; };
  const steer = on => { turn = on; if (on) { put(s.dir); look('show'); rest = 0; } else { wrong = 0; rest = 0; look(at < 0 ? '' : 'wait'); } };
  const show = () => { put(0); tried[at] = true; tries[at] = (tries[at] || 0) + 1; save(); look('show'); };
  // The line about the tube. True while it has the box. back: he turns toward the lip on purpose, which the line about the way must not call wrong
  const tube = (dt, intent, lip) => {
    if (!tip) return false; const known = Number.isFinite(lip), to = s.asked ? s.asked.roll * s.dir : intent.roll * s.dir, some = s.asked ? 0.15 : 0.035; tip.back = known && lip > TUBE.near && to < -some && (tip.said || tip.known);
    if (tip.said && known && !tip.known) { if (held(tip.a, lip > TUBE.far && to < -some, dt, 0.25)) tip.turned = true; if (tip.turned && held(tip.b, lip < TUBE.near && to > some, dt, 0.2)) { tip.known = true; keep.done.tube = [true]; save(); if (tip.on) look('tick'); } }
    if (tip.on) { if (phase === 'tick' ? since > TICK : since > LAST) { tip.on = false; next(); } return true; }
    if (tip.said || tip.known || !tip.may || turn || phase === 'show' || phase === 'tick' || !held(tip.w, known && lip > TUBE.far, dt, TUBE.wait)) return false;
    tip.said = tip.on = true; keep.rides.tube = [(keep.rides.tube?.[0] || 0) + 1]; save(); box.dataset.side = 0; box.dataset.name = 'tube'; text.replaceChildren(TUBE.words); look('show'); return true;
  };
  // The line about pumping the wing: once in a ride, when the wing pulls and he still floats. It goes when he has made the strokes, or flies
  const pump = (dt, info) => {
    if (!beat) return false; if (beat.on) { if (phase === 'tick' ? since > TICK : since > PUMP.stay || !info.pumps) { beat.on = false; next(); return true; } if (phase !== 'tick' && held(beat, info.beat > 0.5, dt, PUMP.does)) { keep.done.pump = [(keep.done.pump?.[0] || 0) + 1]; save(); look('tick'); } return true; }
    if (beat.said || !(info.pumps > PUMP.from) || info.beat > 0.5 || phase === 'tick') return false; if (phase === 'show') { tried[at] = false; tries[at]--; }
    beat.said = beat.on = true; box.dataset.side = 0; box.dataset.name = 'pump'; text.replaceChildren(pumpLine(beat.scheme, { swap: beat.swap, gas: beat.gas, keys: info.keys })); look('show'); return true;
  };
  // The line about turning round, with the arrow: once in a ride, while he flies. It goes when he is round
  const round = (dt, info) => {
    if (!gybe) return false; const off = Number.isFinite(info.down) ? wrap(s.heading - info.down) : NaN; gybe.up = info.height > 0.12 ? (gybe.up || 0) + dt : 0;
    if (gybe.on) { if (phase === 'tick') { if (since > TICK) { gybe.on = false; next(); } } else if (off * gybe.side > GYBE.off) { keep.done.round = [(keep.done.round?.[0] || 0) + 1]; save(); look('tick'); } else if (since > GYBE.stay && !(Math.abs(off) < GYBE.off) || info.height < 0.02) { gybe.on = false; next(); } return true; }
    if (gybe.said || gybe.up < GYBE.flies || !(Math.abs(off) > GYBE.off) || phase === 'show' || phase === 'tick') return false;
    gybe.said = gybe.on = true; gybe.side = -Math.sign(off); box.dataset.side = gybe.side; box.dataset.name = 'round'; text.replaceChildren(`To turn round: ${who} all the way ${gybe.side > 0 ? 'right' : 'left'}, twice`); look('show'); return true;
  };
  const hints = {
    ride(kind, scheme, { assist = 'learn', dir = 0, swap = false, rise = false, gas = true, now = false, soft: gentle = false, deep: far = false } = {}) {
      hints.end(); const S = SCHEMES[scheme], d = Math.sign(dir) || 0; turned = !!(d && lastDir && d !== lastDir); lastDir = d || lastDir; if (keep.off || assist === 'expert' || !S?.learn[kind]) return; who = S.thumbs === 1 ? 'your thumb' : scheme === 'feet' || scheme === 'bar' ? 'both thumbs' : `your ${(scheme === 'look') === (swap && !S.fixed) ? 'left' : 'right'} thumb`; right = 0; wrong = now ? WRONG : 0; rest = AGAIN; turn = false; first = d !== 0; deep = idle = far && d !== 0 && kind === 'surf' && scheme !== 'look'; key = kind + '/' + scheme; names = S.learn[kind]; words = lines(scheme, kind, { swap, rise, gas }); s.dir = Math.sign(dir) || 0; s.heading = 0; s.lip = NaN; s.mean = null; s.slows = false; soft = false; if (gentle && kind === 'surf' && s.dir && scheme !== 'look' && !keep.done.hold && !((keep.rides.hold?.[0] || 0) >= RIDES)) { soft = true; keep.rides.hold = [(keep.rides.hold?.[0] || 0) + 1]; save(); }
      done = keep.done[key] = Array.isArray(keep.done[key]) ? keep.done[key] : []; tries = keep.rides[key] = Array.isArray(keep.rides[key]) ? keep.rides[key] : []; tried = names.map((n, k) => tries[k] >= RIDES); was = null; at = -1; next(); key = kind + '/' + scheme; since = 9; tip = null; gybe = key === 'wing/three' && assist === 'learn' && !((keep.done.round?.[0] || 0) >= GYBE.learned) ? {} : null; beat = kind === 'wing' && !((keep.done.pump?.[0] || 0) >= PUMP.learned) ? { scheme, swap, gas } : null; if (kind === 'surf' && s.dir && scheme !== 'look' && scheme !== 'catch') { const n = (keep.rides.waves?.[0] || 0) + 1; keep.rides.waves = [Math.min(n, 99)]; save(); tip = { a: {}, b: {}, w: {}, known: !!keep.done.tube?.[0], may: !gentle && n >= TUBE.from && !((keep.rides.tube?.[0] || 0) >= RIDES) }; } // the first need not wait for one before it
    },
    frame(t, intent, info = {}) {
      if (!key || !intent) return; const dt = was === null || !(t > was) || t - was > 1 ? 0 : t - was; was = t; if (!dt) return;
      if (info.mode && info.mode !== 'stand' && turn) { steer(false); return; } if (info.mode && info.mode !== 'stand' && !(info.mode === 'kneel' && (names[at] === 'power' || names[at] === 'pull' && key === 'wing/three'))) { if (phase === 'show') { tried[at] = false; tries[at]--; look('wait'); } return; }
      since += dt; if (Number.isFinite(info.heading)) s.heading = wrap(info.heading); s.asked = info.asked; s.lip = info.lip; { const v = info.speed, ok = Number.isFinite(v); s.mean = ok ? (s.mean ?? v) + (v - (s.mean ?? v)) * (1 - Math.exp(-dt / SLOWS.over)) : null; s.slows = ok && s.mean > SLOWS.floor && v < SLOWS.share * s.mean; }
      if (pump(dt, info) || round(dt, info) || tube(dt, intent, info.lip)) return;
      if (s.dir) { // the way comes before any lesson
        const asks = s.asked && s.asked.look === null ? s.asked.roll * s.dir > 0.15 : intent.look === null || intent.look === undefined ? intent.roll * s.dir > 0.035 : wrap(intent.look - s.heading) * s.dir > 0.15; right = asks ? right + dt : 0; wrong = (soft || lost()) && !(deep && !(info.lip < TUBE.near)) && !asks && !tip?.back ? wrong + dt : 0; if (soft && right > HOLD.learned) { keep.done.hold = [true]; save(); soft = false; } rest += dt;
        if (first && !turn) { first = false; steer(true); first = true; return; } if (turn && idle) { if (info.lip < TUBE.near || rest > LAST) { idle = first = false; steer(false); wrong = WRONG; rest = AGAIN; /* now it must be quick */ } return; } if (turn) { if (soft ? right > HOLD.shown : first ? right > 0.2 && since > READ : right > 0.2 || !lost()) { const k = names.findIndex((x, i) => (x === 'lean' || x === 'look') && !done[i]); if (right > 0.2 && k >= 0) { done[k] = true; save(); if (k === at) next(); } first = false; steer(false); } else if (rest > (soft ? HOLD.stay : first ? 2.5 : STAY)) { first = false; steer(false); } return; }
        if (wrong > WRONG && rest > AGAIN && phase !== 'tick') { if (phase === 'show') { tried[at] = false; tries[at]--; } steer(true); return; } if (phase === 'wait' && lead() && (soft || lost() && !asks)) return; // the way is about to be said, and it is the same thumb
      }
      if (at < 0) return; const n = names[at]; if (s.dir && WAITS(n) && (near() || s.slows)) { if (phase === 'show') { tried[at] = false; tries[at]--; save(); look('wait'); } if (phase === 'wait') return; } // not now: he has other worries
      if (phase === 'wait' && !lead() && tip?.may && !tip.said && !tip.known && info.lip > TUBE.far) return; // a ride is short: the tube first, once he can lean
      if (phase === 'wait') { m.up = (m.up || 0) + dt; if (m.up > FIRST && since > (PAUSE[n] ?? 0.8) || PAUSE[n] === 3 && since > 0.8 && info.height < 0.08) { m = {}; show(); } } // pumping: at once when the foil has come down
      else if (phase === 'show') { if (since > READ && DONE[n](m, intent, s, dt)) { done[at] = true; save(); look('tick'); } else if (since > LAST) next(); }
      else if (phase === 'tick' && since > TICK) next();
    },
    end() { key = ''; turn = first = deep = idle = false; tip = beat = gybe = null; look(''); },
    get on() { return !keep.off; }, set on(v) { hints.end(); keep.off = !v; if (v) { keep.done = {}; keep.rides = {}; } save(); }
  };
  shut.onclick = () => { if (phase !== 'show') return; if (turn) { const w = idle; first = idle = false; steer(false); if (!w) rest = -1e9; return; } if (beat?.on) { beat.on = false; next(); return; } if (gybe?.on) { gybe.on = false; keep.done.round = [(keep.done.round?.[0] || 0) + 1]; save(); next(); return; } if (tip?.on) { tip.on = false; keep.rides.tube[0]++; save(); next(); return; } tries[at]++; save(); next(); }; // counts as two of its four rides: a thumb may have landed there by accident
  look(''); return hints;
}
