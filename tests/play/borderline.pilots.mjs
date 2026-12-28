// Four pilots for the borderline day, on the real ride with two simulated thumbs at Learn. node tests/play/borderline.pilots.mjs [seeds] [first seed] [who,who]
// All pull the same way once they have begun: thumb up and held until they come down again, or the try is over. They differ ONLY in when they begin:
//   look    reads the water upwind, as roughly as it can be read off the picture, and begins when a dark band that goes on for a while is about to reach him
//   random  begins at moments drawn by lot, waiting as long on average as the one who looked did on the same day
//   feel    looks at nothing and begins when the wind on his face is strong
//   always  begins whenever he may
// A pilot never sees the wind field: look is given the ripples (what darkens the water) with errors, not the wind.
import { Game } from '../../src/play/game.js'; import { Controls } from '../../src/input/controls.js'; import { clamp } from '../../src/input/intent.js'; import { createBorderline } from '../../src/play/borderline.js'; import { OpenSea } from '../../src/sea.js'; import { windFor } from '../../src/wind.js';
const lot = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const EYES = { bands: [10, 30, 60, 100, 150, 210], error: 0.05, far: 0.2, every: 0.5 }; // m upwind; error of a reading in shares of the mean wind (the picture alone: about 0.03); error of a distance; s between looks
export function rideDay({ seed = 1, who = 'look', wait = 40, rules = {}, watch } = {}) {
  const B = createBorderline({ rules, storage: { getItem: () => null, setItem() {} } }), day = B.day({ seed }), F = new OpenSea(day.place, day.settings), t0 = B.begin(F), air = windFor(F), G = new Game({ field: F, air }), E = EYES, r = lot(seed * 7919 + 13), chance = lot(seed * 104729 + 7), g = {}, U = day.mean, limit = day.need / U - 1, ca = Math.cos(F.head), sa = Math.sin(F.head), v = new Float64Array(3);
  G.set({ kind: day.kind, start: day.start, gear: day.gear }); G.think(1e9); G.next.t = G.next.release = t0; Object.assign(G.next.start, { x: 0, z: 0, y: F.at(0, 0, t0).y, speed: day.speed }); G.face(G.next); G.ready();
  const X = new Controls({ scheme: 'three', real: true, assist: 'learn' }), ends = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }], drift = E.bands.map(() => 2 * r() - 1), stretch = 1 + E.far * (2 * r() - 1), next = () => -wait * Math.log(1 - chance()); let go = false, clock = 0, look = 0, until = next(), felt = U, idle = 0, had = B.tries, thumb = 0;
  // How much more wind than usual the water shows at each distance upwind; the errors wander slowly, so that looking twice does not remove them.
  const read = (x, z, t) => E.bands.map((d, i) => { const D = d * stretch; drift[i] = clamp(drift[i] * 0.9 + 0.75 * (r() + r() - 1), -2, 2); let q = 0; for (const c of [-0.15, 0, 0.15]) q += F.gust.at(x - D * ca - c * D * sa, z - D * sa + c * D * ca, t, g).r / 3; return q / U + E.error * drift[i]; });
  const input = { intent: X.intent, ends, update: (dt, c) => { thumb = clamp(thumb + (go ? 2 : -4) * dt, 0, 1); ends[1].on = thumb > 0; ends[1].y = thumb; return X.step(dt, ends, { kind: 'wing', ...c }, false); } };
  G.start(); while (!B.over && G.state === 'ride') {
    const p = G.pose.board.p, dt = 1 / 30; if (!go) { idle += dt; until -= dt; air(p[0], p[1] + 1.5, p[2], G.t, v); felt += (Math.hypot(v[0], v[2]) / 0.86 - felt) * (1 - Math.exp(-dt / 1.5)); if ((look -= dt) <= 0) { look = E.every; const w = who === 'look' ? read(p[0], p[2], G.t) : null, m = (a, b) => w.slice(a, b).reduce((x, y) => x + y, 0) / (b - a); if (thumb === 0 && (who === 'look' ? m(0, 2) > limit - 0.03 && m(2, 6) > limit - 0.03 : who === 'feel' ? felt > 0.98 * day.need : who === 'always' ? true : until <= 0)) { go = true; clock = 0; } } }
    G.advance(dt, input, 0); if (G.state !== 'ride') break; const b = G.pose.board.p; B.step(dt, F, G.t, G.pose, { height: b[1] - F.at(b[0], b[2], G.t).y, power: thumb }); clock += dt; if (go && clock > 2 && !B.pulling) { go = false; until = next(); } watch?.({ B, F, G, go });
  }
  return { ...B.end().numbers, fell: G.state !== 'ride', wait: idle / Math.max(1, had - B.tries), day, t0, coming: B.spells(F, t0) };
}
export function compare(seeds, o = {}) { return seeds.map(seed => { const look = rideDay({ seed, ...o, who: 'look' }), rest = who => rideDay({ seed, ...o, who, wait: look.wait }); return { seed, look, random: rest('random'), ...(o.all ? { feel: rest('feel'), always: rest('always') } : {}) }; }); }
if (process.argv[1] === (await import('url')).fileURLToPath(import.meta.url)) {
  const n = +(process.argv[2] || 12), from = +(process.argv[3] || 1), rows = compare(Array.from({ length: n }, (_, i) => i + from), { all: true }), who = ['look', 'random', 'feel', 'always'], sum = (w, k) => rows.reduce((a, r) => a + +r[w][k], 0);
  for (const r of rows) console.log(String(r.seed).padStart(3), '| ' + who.map(w => `${w} ${r[w].flown.toFixed(0)} s, ${r[w].used}/${r[w].gusts}, tries ${r[w].tries}${r[w].fell ? ' fell at ' + r[w].seconds.toFixed(0) : ''}`).join(' | '), '|', r.look.coming.map(q => q.join('-')).join(' '));
  for (const w of who) console.log('SUM', w, n, sum(w, 'flown').toFixed(0), sum(w, 'flights'), sum(w, 'used'), sum(w, 'gusts'), sum(w, 'tries'), sum(w, 'fell'), `better than random on ${rows.filter(r => r[w].flown > r.random.flown).length}`);
}
