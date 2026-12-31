// Where on the wave does a ride begin? The real game without a browser: it chooses its waves and its starts as on the page (Helped, the suggested board, no thumb), and at the moment he lets go of the rope or is up on his feet this looks where he is. docs/TAKEOFF.md says where real surfers begin.
//   node tools/takeoff.mjs                          every break, at its usual size and a smaller and a larger one, on the start the page offers first and on the other
//   node tools/takeoff.mjs mavericks teahupoo       only these
//     --sizes=1 or 0.7,1,1.2 (the size slider)   --n=4 (waves)   --start=tow|prone   --json=FILE (every wave)   --tree=/path/of/another/checkout, to compare two versions
//     --at=0,20 (what if: he may start only from 0 to 20 m from the peak, the nearest to it first)   --lead=1.5 (what if: at most so many times the fall time of the wave before the lip; the game has LEAD.most)   --trial=2.2 (what if: a start is taken when he stood so many s without a thumb, at every place)
// A line for each place, size and start: means of the waves, and from the least to the most where that says more.
//   first   the page begins with this start      board   the suggested one
//   face    m from the trough to the crest where he is; of it in brackets how much of the height it has where the wave breaks first, at that moment
//   up      how far up that face he is: 0 trough, 1 crest      slope   of the water there, degrees; the steepest third of the face
//   peak    m along the crest from where this wave breaks first, + on the way he will ride (toward the shoulder), - behind the peak; and what share of his side's wall that is
//   lip     s until the lip comes to where he is; m along the crest to where it breaks now, or 'whole' if nothing of the wave has broken yet, with the s until it does
import { readFileSync, writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), T = resolve(opt.tree || new URL('..', import.meta.url).pathname), get = p => import(pathToFileURL(T + '/' + p));
const [{ Game, STEP }, { field, floors }, { SeaFloor }, { windFor }, P, { Controls }, S, { LIST, ROWED = Object.keys(LIST) }, { CONTACT }, { BREAKS }] = await Promise.all(['src/play/game.js', 'tests/helpers.mjs', 'src/floor.js', 'src/wind.js', 'src/play/places.js', 'src/input/controls.js', 'src/play/spots.js', 'src/play/paddles.js', 'src/field.js', 'src/breaks.js'].map(get));
const N = +(opt.n || 4), sizes = (opt.sizes || '1,0.7,1.2').split(',').map(Number), asked = args.filter(a => !a.startsWith('--')), OFF = { on: false, x: 0, y: 0 }, deg = s => Math.atan(s) * 180 / Math.PI, mean = v => v.reduce((a, b) => a + b, 0) / v.length;
const few = (v, d = 0) => { const a = Math.min(...v), b = Math.max(...v); return a.toFixed(d) === b.toFixed(d) ? a.toFixed(d) : `${mean(v).toFixed(d)} (${a.toFixed(d)} to ${b.toFixed(d)})`; };

if (opt.at) { const [a, b] = opt.at.split(',').map(Number), usual = S.Scout.prototype.best; S.Scout.prototype.best = function* (r, wish, near) { const all = yield* usual.call(this, r, wish, near), dir = all[0]?.dir, lead = all[0]?.lead, v = S.START.along * r.C, out = []; if (dir) for (let d = a; d <= b; d += 5) { const z = r.peak + dir * d; if (z >= r.from && z <= r.to) out.push({ z, dir, lead, room: this.room(r, z, r.breaks(z) - lead, dir, v), worth: -d }); } return out; }; }
if (opt.lead) S.LEAD.most = +opt.lead; if (opt.trial) { for (const k in S.LONGER) S.LONGER[k] = 0; S.TRY.secs = +opt.trial; }

// Where the point p of the water is on wave i at time t
function look(E, r, p, t, dir) {
  const [x, , z] = p, H = E.size, front = (c, z, t) => { E.place(c, z, t, 1); return [E.top, E.low]; }, c = E.crest(x - 0.4 * H, z, t, 1.2 * H, 0.06 * H), [top, low] = front(c, z, t), steep = E.fall(c, z, t), d = 0.05 * H, slope = (E.height(x - d, z, t) - E.height(x + d, z, t)) / (2 * d), y = E.height(x, z, t);
  const [T1, L1] = front(r.crestAt(r.peak), r.peak, r.first), wall = Math.abs(r.sides[dir].end - r.peak) || NaN, m = dir * (z - r.peak), late = r.breaks(z) - t;
  // the nearest place on the crest where it breaks already, from him back toward the peak
  let lip = t >= r.first ? Math.abs(m) : NaN; if (t >= r.first) for (let q = 0; q < Math.abs(m); q += 0.5) if (r.breaks(z - Math.sign(m) * q) <= t) { lip = q; break; }
  return { face: top - low, up: (y - low) / (top - low), slope: deg(slope), steep: deg(steep), peak: m, part: m / wall, wall, late, lip, whole: r.first - t, tall: T1 - L1, from: r.peak, first: r.first, crest: r.C, peel: r.sides[dir].pace };
}

const rows = [];
for (const place of P.places().filter(p => !p.open && !p.calm && BREAKS[p.use] && (!asked.length || asked.includes(p.key)))) for (const size of sizes) {
  const s = P.settings(place, size, NaN, 'surf', 'tow'), F = field(place.use, s), air = windFor(F); if (floors.breaks[place.use]) F.floor = new SeaFloor(floors, place.use);
  const G = new Game({ field: F, air }), E = new S.Scout(F), towOnly = S.towed(place.use, F.s.size), rowed = ROWED.includes(place.use) && !!LIST[place.use]?.[(G.set({ kind: 'surf', start: 'prone', board: null, aid: 'ride', stance: 1 }), G.choice.gear)], usual = rowed && !towOnly ? 'prone' : 'tow'; // as rows() and towOnly() in src/play/main.js have it
  for (const start of ['tow', 'prone'].sort(a => a === usual ? -1 : 1)) {
    if (start === 'prone' && towOnly || opt.start && opt.start !== start) continue;
    G.home?.(); G.use(F, air); G.plan = G.next = null; G.t = 0; G.set({ kind: 'surf', start, board: null, aid: 'ride', stance: 1, side: S.BOTH.includes(place.use) ? F.def.dir || 0 : 0, deep: false }); const board = G.choice.gear, got = []; let flat = 0, fell = 0, lost = 0;
    for (let n = 0; n < N; n++) {
      while (!G.learn(1000)); const plan = G.ready(); if (plan.open) { flat++; if (n > 0) break; continue; } G.start(); const X = new Controls({ scheme: 'one', real: true, assist: 'ride' }), input = { intent: X.intent, update: (dt, c) => X.step(dt, [OFF, OFF], { kind: 'surf', ...c }, false) };
      for (let k = 0; k < 40 / STEP && G.state === 'ride' && !G.begun; k++) G.advance(STEP, input, 0); if (!G.begun) { fell++; continue; }
      const t = G.t, p = [...G.pose.board.p], g = E.read(plan.wave); let r; do r = g.next(); while (!r.done); r = r.value; if (!r) { lost++; continue; }
      const q = look(E, r, p, t, plan.dir); let secs = 0; while (secs < 10 && G.state === 'ride') { G.advance(STEP, input, 0); secs += STEP; } // still on his feet after 10 s, with no thumb?
      got.push({ wave: plan.wave, t, dir: plan.dir, paddled: !!plan.paddle, good: plan.good, stood: secs, ...q }); }
    const row = { place: place.key, size, start, first: start === usual, board, flat, fell, lost, got }; rows.push(row); const v = k => got.map(g => g[k]), broke = got.filter(g => !(g.whole > 0));
    console.log(`${place.key.padEnd(9)} ${size.toFixed(2)} ${start === 'prone' ? 'paddle' : 'tow   '} ${start === usual ? 'first' : 'other'} ${board.padEnd(8)} ${got.length ? `face ${few(v('face'), 1)} m (${mean(got.map(g => g.face / g.tall)).toFixed(2)} of ${mean(v('tall')).toFixed(1)}) | up ${few(v('up'), 2)} | slope ${mean(v('slope')).toFixed(0)}, steepest ${mean(v('steep')).toFixed(0)} | peak ${few(v('peak'))} m, ${(100 * mean(v('part'))).toFixed(0)} % of ${mean(v('wall')).toFixed(0)} | lip ${few(v('late'), 1)} s, ${broke.length ? few(broke.map(g => g.lip)) + ' m' : 'whole'}${got.length > broke.length ? ` (${got.length - broke.length} of ${got.length} whole, ${mean(got.filter(g => g.whole > 0).map(g => g.whole)).toFixed(1)} s)` : ''} | stands ${few(v('stood'), 0)} s` : 'no start'}${start === 'prone' && got.length ? ` | ${got.filter(g => g.paddled).length} by strokes alone` : ''}${flat ? ` | ${flat} no wave` : ''}${fell ? ` | ${fell} never up` : ''}${lost ? ` | ${lost} not read` : ''}`);
  } }
if (opt.json) writeFileSync(opt.json, JSON.stringify(rows)); process.exit(0);
