// Simulated thumbs on the real ride (src/ride) and the real sea. node tests/input/waves.pilots.mjs [kind] [runs] [secs]
// The hands see 0.265 s late and move only two thumbs, through createInput's own Controls. They know the scheme from the first second and never tire: this shows what CAN be ridden, not what is easy.
import { existsSync } from 'node:fs'; import { field, KEYS } from '../helpers.mjs'; import { createRide } from '../../src/ride/index.js'; import { oceanFor, airFor } from '../../src/ride/ocean.js'; import { windFor } from '../../src/wind.js';
import { Controls } from '../../src/input/controls.js'; import { SCHEMES, schemesFor } from '../../src/input/schemes.js'; import { headingOf } from '../../src/input/run.js'; import { clamp, wrap } from '../../src/input/intent.js'; import { hands, REACTION, HAND } from './pilots.mjs';
export const DT = 1 / 120, OPEN = existsSync(new URL('../../src/sea.js', import.meta.url)) ? new (await import('../../src/sea.js')).OpenSea('open', { ms: 8.5, seed: 3 }) : null;
export const PLACES = [...KEYS, ...(OPEN ? ['open'] : [])];
const lot = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647, keep = new Map(), once = (k, f) => { if (!keep.has(k)) keep.set(k, f()); return keep.get(k); };
export const GEAR = { surf: { teahupoo: 'short', pipeline: 'short', mavericks: 'gun', nazare: 'gun', steamer: 'longboard', open: 'gun' }, surffoil: { open: 'easy' }, wing: { open: 'easy' } }, gearOf = (kind, place) => GEAR[kind][place] ?? 'fast';
const seaOf = place => once(place, () => { const F = place === 'open' ? OPEN : field(place, {}); return { F, ocean: oceanFor(F), air: airFor(windFor(F)), side: airFor(place === 'open' ? windFor(F) : windFor(F, { speed: 8.5, dir: 90 })) }; }); // for the wing a side wind of 8.5 m/s, the breaks' own wind is too light
export const rideOf = (kind, place, gear = gearOf(kind, place)) => { const S = seaOf(place); return once(kind + place + gear, () => createRide({ kind, gear, ocean: S.ocean, air: kind === 'wing' ? S.side : S.air })); };
// Where run `seed` begins: on the front of some wave, a little before it breaks. On the open sea: anywhere, downwind, or across the wind with a wing.
export function spot(kind, place, seed) {
  const { F } = seaOf(place), r = lot(seed * 7919 + 77); r(); if (place === 'open') { const down = (F.R?.dir ?? F.dir ?? 0); return { x: 0, z: 200 * r(), t: 40 + 100 * r(), heading: kind === 'wing' ? 0 : 0.3 * (r() - 0.5), speed: kind === 'surf' ? 6 : 7.5, w: null }; }
  const w = F.wave(1 + Math.floor(r() * 30)), z = w.zp + (r() - 0.3) * 80 * w.dir; let t = w.T - 40; const te = -4 + 3 * r(); while (F.clock(w, z, t, {}).te < te) t += 0.05; return { t, z, x: F.crestX(w, z, t) + 2 + 12 * r(), heading: w.dir * 0.8 * r(), speed: F.C * (0.9 + 0.3 * r()), w };
}
// Rides once. o: { kind, place, scheme, assist, seed, secs, how: 'thumbs' | 'none' | 'course' }. course: no thumbs, only { look: first heading }, for comparison.
export function ride({ kind, place, scheme = 'one', assist = 'learn', seed = 1, secs = 20, how = 'thumbs', gear, gains = {}, watch, controls = {} }) {
  const { F } = seaOf(place), R = rideOf(kind, place, gear), s = spot(kind, place, seed), K = { head: 1.6, turn: 0.7, lean: 1.2, rate: 0.35, most: 0.45, ...gains }; R.reset({ x: s.x, z: s.z, heading: s.heading, speed: s.speed, start: 'stand', t: s.t });
  const C = new Controls({ scheme, assist, real: true, ...controls }), c = { kind, heading: s.heading, speed: s.speed, stance: 1, tack: 1 }, ends = [{ on: true, x: 0, y: 0 }, { on: SCHEMES[scheme].thumbs > 1, x: 0, y: 0 }], hand = [[0, 0], [0, 0]], wob = [0, 0, 0, 0], r = lot(seed * 131 + 9), past = [], P = {}, still = { look: s.heading, sheet: 0.5 }; let t = s.t, slow = 0, top = s.speed, seen = null, dh = 0, dl = 0, gaze0 = null; const f = 1 - Math.exp(-DT / HAND);
  const see = () => { R.pose(P); const b = P.board.p, m = P.rider.com, h = headingOf(P.board.q), dx = m[0] - b[0], dz = m[2] - b[2]; let off = 0; if (s.w) off = b[0] - F.crestX(s.w, b[2], t); return { t, h, lean: Math.atan2(-dx * Math.sin(h) + dz * Math.cos(h), m[1] - b[1]), off, y: R.foil ? R.gear.foil.mast - R.info.foilDepth : 0 }; };
  let i = 0; const lim = secs / DT; for (; i < lim && R.mode !== 'swim'; i++) {
    const now = see(); let I = still; c.heading = now.h; c.speed = R.info.speed; if (R.wing) c.tack = R.wing.tack;
    if (how !== 'course') {
      if (how === 'thumbs') { past.push(now); while (past.length > 2 && past[1].t <= t - REACTION) past.shift(); const a = past[0], b = past[1] ?? a; if (seen && a.t > seen.t) { const d = a.t - seen.t, g = 1 - Math.exp(-d / 0.05); dh += (wrap(a.h - seen.h) / d - dh) * g; dl += ((a.lean - seen.lean) / d - dl) * g; } seen = a;
        const L = REACTION + HAND, aim = kind === 'wing' || !s.w ? s.heading : s.w.dir * clamp(0.55 + 0.09 * (a.off - 6), 0, 1.15), err = wrap(aim - a.h - dh * L), want = { steer: assist === 'learn', stroke: 0, sheet: 0.5, gaze: 0 }; let roll = clamp(K.head * err - K.turn * dh * 0.3, -K.most, K.most);
        if (assist === 'raw' || assist === 'expert') roll = clamp(K.lean * (0.5 * roll - a.lean - dl * L) - K.rate * dl, -1, 1); want.roll = roll; want.fore = kind === 'surf' ? 0 : clamp(1.2 * (a.y - R.gear.foil.mast * 0.5), -0.5, 0.5) * -1;
        if (scheme === 'look') { gaze0 ??= s.heading; want.gaze = wrap(aim - gaze0); if (!want.steer) want.gaze = 0; } const to = hands(scheme, want, kind, C.gas); for (let j = 0; j < 4; j++) { const p = j >> 1, q = j & 1; wob[j] += -1.5 * wob[j] * DT + Math.sqrt(DT) * 0.05 * (r() + r() + r() - 1.5) * 2; hand[p][q] += (clamp(to[p][q] + wob[j]) - hand[p][q]) * f; }
        for (let p = 0; p < 2; p++) if (ends[p].on) { ends[p].x = clamp(hand[p][0]); ends[p].y = clamp(hand[p][1]); } } else { ends[0].on = ends[1].on = false; }
      I = C.step(DT, ends, c);
    }
    R.step(t, DT, I); t += DT; top = Math.max(top, R.info.speed); watch?.(R, t, I, P, F); slow = R.info.waterSpeed < 1.5 ? slow + DT : 0; if (slow > 1) break;
  }
  return { secs: (i - (slow > 1 ? 1 / DT : 0)) * DT, why: R.mode === 'swim' ? R.why() : slow > 1 ? 'sank' : 'time', top, spot: s, t };
}
if (process.argv[1] === (await import('url')).fileURLToPath(import.meta.url)) {
  const only = process.argv[2], n = +(process.argv[3] || 10), secs = +(process.argv[4] || 20), med = a => a.sort((x, y) => x - y)[a.length >> 1];
  for (const kind of ['surf', 'surffoil', 'wing']) { if (only && only !== kind) continue; for (const place of PLACES) { const row = (label, o) => { const T = [], why = {}; for (let s = 1; s <= n; s++) { const q = ride({ kind, place, seed: s, secs, ...o }); T.push(q.secs); why[q.why] = (why[q.why] || 0) + 1; } console.log(kind.padEnd(9) + place.padEnd(10) + label.padEnd(15), (T.reduce((a, b) => a + b) / n).toFixed(1).padStart(5), med(T).toFixed(1).padStart(5), ' ', Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ')); };
    row('course only', { how: 'course' }); row('no thumbs', { how: 'none' }); for (const scheme of schemesFor(kind)) for (const assist of ['learn', 'ride', 'raw', 'expert']) row(scheme + ' ' + assist, { scheme, assist }); } }
}
