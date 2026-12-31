// A long soak: looks for things that go wrong only by luck. Random moments in a long session, at every break, with the sliders at their ends, in between or as each break has them.
//   node tests/soak.mjs [--seed 1] [--minutes 10] [--moments 2000] [--hours 6] [--gap 5] [--break key,key] [--only N] [--json FILE]
// moments: for each break; minutes: stops there, whatever is left (the moments go round the breaks, so all get the same share). Every moment depends on seed, break and its number alone: --break K --only N does one again and prints it.
// Exit code 1 when something failed. Needs src/field.js with the modules it imports, src/cameras.js and data/. The sliders' ends are read from src/app.js if it is there. Nothing here checks the GPU.
// What counts as wrong:
//   nan     a height, normal, speed or camera that is not a finite number, or any exception
//   order   sheets of water at one place that do not make sense: water inside water, or a hole, more than 2 cm thick, before the lip has landed. Afterwards the drawn sheets do cross, and that is only counted
//   fold    the bumps turn a section back on itself by more than 2 mm where the smooth one does not. More than 2 cm, or more than 4 in 1000 sections, is a failure (as tests/rough.test.mjs has it)
//   jump    between two frames 1/60 s apart the surface moves further than water can, or a step is left however short the time between two looks. Steps over 2 cm fail. The same for the cameras: over 20 cm
//   edge    a step of more than 2 cm in height where the section of a wave ends and open water begins
//   jagged  the surface of a wave steeper than 45 degrees before clock -3, while it is still far from breaking; more than 1 section in 100 fails
//   memory  an answer that depends on what was asked before
//   lurch   a camera that suddenly turns: more than 0.5 degrees faster from one frame to the next
//   dry     no rideable wave for longer than --gap minutes, at any setting tried; a wave counts when it throws a lip, is at least 0.6 of the size asked for and runs along the reef for 3 s or more (assumed)
import { readFileSync, existsSync, writeFileSync } from 'fs'; import { gunzipSync } from 'zlib'; import { decodeAtlas } from '../src/atlas.js'; import { WaveField } from '../src/field.js'; import { BREAKS } from '../src/breaks.js'; import { COLS } from '../src/layout.js'; import { CAMERAS, cameraAt, focusWave, waveAfter } from '../src/cameras.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : typeof d === 'number' ? +process.argv[i + 1] : process.argv[i + 1]; }, SEED = arg('seed', 1), LIMIT = arg('minutes', 10) * 6e4, HOURS = arg('hours', 6), GAP = arg('gap', 5), ONLY = arg('only', -1), MOMENTS = ONLY >= 0 ? ONLY + 1 : arg('moments', 2000);
const KEYS = arg('break', '') ? arg('break', '').split(',') : Object.keys(BREAKS), root = f => new URL('../' + f, import.meta.url), raw = f => { const b = gunzipSync(readFileSync(root('data/' + f))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const atlas = decodeAtlas(JSON.parse(readFileSync(root('data/sections.json'))), raw('sections.bin.gz'), raw('flow.bin.gz')), G = 9.81, FRAME = 1 / 60, FAST = 4; // no water in the baked sections goes faster than FAST sqrt(gL)

// ---- settings ----
const ENDS = { size: [0.5, 1.45], swell: [-1, 1], period: [9, 24], angle: [22, 70], hollow: [0, 1], sets: [0, 1.5], wind: [0, 25] };
if (existsSync(root('src/app.js'))) { const s = readFileSync(root('src/app.js'), 'utf8').match(/const SLIDERS = \[[\s\S]*?\n\];/)?.[0] || ''; for (const [, k, a, b] of s.matchAll(/\['(\w+)', '[^']*', (-?[\d.]+), (-?[\d.]+),/g)) ENDS[k] = [+a, +b]; }
const random = (...k) => { let s = 0x9e3779b9; for (const c of k.join('/')) s = Math.imul(s ^ c.charCodeAt(0), 0x01000193) >>> 0; return () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// One moment in eight as the break has it, two anywhere between the ends, the rest with every slider at one of its ends. The seed of the swell changes too, except in the first group.
function settings(r) { const how = r(), set = {}; if (how < 0.125) return { set, how: 'usual' }; for (const [k, [a, b]] of Object.entries(ENDS)) set[k] = how < 0.375 ? a + (b - a) * r() : r() < 0.5 ? a : b; set.seed = 1 + Math.floor(1000 * r()); return { set, how: how < 0.375 ? 'between' : 'ends' }; }

// ---- what went wrong ----
const found = {}, count = {}, stat = {}; const note = (kind, key, size, where) => { const o = (found[kind] ||= {})[key] ||= { n: 0, usual: 0, worst: [] }; o.n++; if (where.how === 'usual') o.usual++; o.worst.push({ size, ...where }); o.worst.sort((a, b) => b.size - a.size); o.worst.length = Math.min(5, o.worst.length); }, most = (k, key, v) => { const o = stat[k] ||= {}; if (!(v <= o[key])) o[key] = v; }, tick = (k, key) => { (count[k] ||= {})[key] = (count[k][key] || 0) + 1; };
const finite = L => L.every(h => [h.y, h.nx, h.ny, h.nz, h.u, h.v, h.w, h.turbulence].every(Number.isFinite));
// Halves the time between two looks again and again, each time keeping the half with the larger step. What is left after 12 halvings, 4 microseconds, is a jump. at(t): list of numbers, or null
const left = (at, a, b, dist) => { let p = at(a), q = at(b); for (let i = 0; i < 12 && p && q; i++) { const m = (a + b) / 2, o = at(m); if (!o) return { d: 0, t: m }; if (dist(p, o) > dist(o, q)) { b = m; q = o; } else { a = m; p = o; } } return { d: p && q ? dist(p, q) : 0, t: a }; };
// Going down, sheets have to be the top of water, then its underside, and so on, and end in water; the highest first. gap: how thick the part is where that is wrong
const tangled = L => { let water = 0, gap = 0; for (let k = 0; k < L.length; k++) { if (k && L[k].y > L[k - 1].y) return { gap: 9 }; water += L[k].up ? 1 : -1; if (k + 1 < L.length ? water < 0 || water > 1 : water !== 1) gap = Math.max(gap, k + 1 < L.length ? L[k].y - L[k + 1].y : 1); } return { gap }; };
const far = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));

function moment(key, n, talk) {
  const r = random(SEED, key, n), { set, how } = settings(r), where = { n, how, set }, f = new WaveField(atlas, key, set), P = f.s.period; let t = 3600 * HOURS * r(); tick('moments', key);
  // A wave that is standing somewhere now, at a random place along the reef; now and then well outside it.
  const old = f.before, w = f.wave(Math.floor(t / P) + 2 - Math.floor(r() * (old + 3))), z = w.zp + (r() - 0.5) * (r() < 0.8 ? 1.8 : 4) * w.reach, aim = q => { for (let i = 0; i < 3; i++) t += (q - f.joints(w, z, t).te) * w.tu; }; if (r() < 0.5) aim(-4 + 10 * r()); if (!(t > 0)) t = r(); // half of the moments while that slice breaks
  const j = f.joints(w, z, t), top = FAST * Math.sqrt(G * w.L); Object.assign(where, { t, wave: w.i, kind: w.kind, z, clock: +j.te.toFixed(2) });
  // Sections: folds, and steps in time of the columns.
  const cut = q => { const J = f.joints(w, z, q), a = f.slice(w, J, z, q, f.ragged(w, J, z)); for (let c = 0; c < COLS; c++) f.bumpy(a, c); return { X: Float64Array.from(a.X), Y: Float64Array.from(a.Y), x: Float64Array.from(a.x) }; };
  const a = cut(t); for (let c = 0; c < COLS; c++) if (!Number.isFinite(a.X[c] + a.Y[c])) { note('nan', key, 1, { ...where, what: 'column ' + c }); return; }
  const folds = (a, at) => { tick('sections', key); let fold = 0, col = 0; for (let c = 1; c < COLS; c++) if ((a.x[c] - a.x[c - 1]) * (a.X[c] - a.X[c - 1]) < 0 && Math.abs(a.X[c] - a.X[c - 1]) > fold) { fold = Math.abs(a.X[c] - a.X[c - 1]); col = c; } most('fold, m', key, fold); if (fold > 2e-3) note('fold', key, fold, { ...at, col }); };
  folds(a, where); for (let i = 0; i < 10; i++) { const Z = w.zp + (r() - 0.5) * 2 * w.reach, q = t + (-4 + 10 * r() - f.joints(w, Z, t).te) * w.tu; if (!(q > 0)) continue; const J = f.joints(w, Z, q); if (!(J.life > 0)) continue; const s = f.slice(w, J, Z, q, f.ragged(w, J, Z)); for (let c = 0; c < COLS; c++) f.bumpy(s, c); folds(s, { ...where, t: q, z: Z, clock: +J.te.toFixed(2) }); }
  // Out at sea, long before it breaks, a wave is smooth: with its chop it must not be steeper than 45 degrees.
  if (j.te < -3 && j.life > 0.5) { tick('sections before clock -3', key); let steep = 0, col = 0; for (let c = 1; c < COLS; c++) { const s = Math.abs((a.Y[c] - a.Y[c - 1]) / Math.max(1e-6, Math.abs(a.X[c] - a.X[c - 1]))); if (s > steep) { steep = s; col = c; } } most('slope before clock -3', key, steep); if (steep > 1) note('jagged', key, steep, { ...where, col }); }
  if (j.life > 1e-3) { const b = cut(t + FRAME), m = cut(t + FRAME / 2); let d = 0, C = 0; for (let c = 0; c < COLS; c++) { const e = Math.hypot(m.X[c] - (a.X[c] + b.X[c]) / 2, m.Y[c] - (a.Y[c] + b.Y[c]) / 2), v = Math.hypot(b.X[c] - a.X[c], b.Y[c] - a.Y[c]) / FRAME / top; most('column speed over the fastest water', key, v); if (e > d) { d = e; C = c; } }
    if (d > 4e-3) { const o = left(q => { const s = cut(q); return [s.X[C], s.Y[C]]; }, t, t + FRAME, far); most('column step', key, o.d); if (o.d > 0.01) note('jump', key, o.d, { ...where, what: 'column ' + C, at: o.t }); } }
  // Both ends of the section, where it hands over to open water: heights 1 mm to each side.
  if (j.life > 1e-3) for (const c of [0, COLS - 1]) { const x = a.X[c], p = f.layers(x - 1e-3, z, t), q = f.layers(x + 1e-3, z, t); if (p.length !== 1 || q.length !== 1) continue; const d = Math.abs(p[0].y - q[0].y); tick('ends of sections', key); most('step at the end of a section, m', key, d); if (d > 0.02) note('edge', key, d, { ...where, x, what: 'column ' + c }); }
  // Fixed places in the water, across the wave: what a board, a camera or a hull would ask.
  for (let i = 0; i < 12; i++) {
    const x = j.crest + (j.next - j.crest) * (r() - 0.5) * 0.9 + (r() - 0.35) * 2.4 * w.L, L = f.layers(x, z, t), M = f.layers(x, z, t + FRAME), at = { ...where, x }; tick('places', key);
    if (!L.length || !finite(L) || !finite(M)) { note('nan', key, 1, { ...at, what: 'layers' }); continue; } const o = tangled(L); if (o.gap > 0.02) { if (j.te > w.td && o.gap < 9) { tick('places where drawn sheets cross after the landing', key); most('sheets crossed after the landing, m', key, o.gap); } else note('order', key, o.gap, { ...at, what: L.map(h => h.y.toFixed(3) + (h.up ? '^' : 'v')).join(' ') }); }
    if (L.length === 1 && M.length === 1) { const dy = M[0].y - L[0].y, rate = h => (h.u * h.nx + h.v * h.ny + h.w * h.nz) / Math.max(0.05, h.ny), extra = Math.abs(dy - FRAME * (rate(L[0]) + rate(M[0])) / 2);
      if (extra > 0.01) { const o = left(q => { const h = f.layers(x, z, q); return h.length === 1 ? [h[0].y] : null; }, t, t + FRAME, far); most('step at a place', key, o.d); if (o.d > 0.01) note('jump', key, o.d, { ...at, what: 'height at a place', at: o.t }); else if (extra * Math.min(1, L[0].ny) > top * FRAME) note('jump', key, extra, { ...at, what: 'too fast' }); } most(`height gained over what the water carries ${j.te > w.td ? 'after' : 'before'} the landing, m in a frame`, key, extra); } }
  // The water around a point in the air, on the surface and under it; and the same question to a new field, in case an answer depended on what was asked before.
  { const x = j.crest + (r() - 0.3) * 2 * w.L, y0 = f.layers(x, z, t)[0].y, pts = new Float64Array([-3, 0, 1].flatMap(d => [x, y0 + d, z])), out = [...f.contactMany(pts, t)], W = [-3, 0, 1].flatMap(d => Object.values(f.water(x, y0 + d, z, t)).filter(v => typeof v === 'number')); if (![...out, ...W].every(v => !Number.isNaN(v))) note('nan', key, 1, { ...where, x, what: 'contactMany or water' });
    const g = new WaveField(atlas, key, set), one = JSON.stringify([g.layers(x, z, t), [...g.contactMany(pts, t)]]), two = JSON.stringify([f.layers(x, z, t), [...f.contactMany(pts, t)]]); if (one !== two) note('memory', key, 1, { ...where, x, what: 'a new field answers differently' }); }
  // Every camera, as the page asks: it stays on the wave being watched.
  const hint = focusWave(f, t).w.i, cuts = focusWave(f, t + 2 * FRAME, hint).w.i !== hint; for (const c of Object.keys(CAMERAS)) { if (cuts && c === 'barrel') continue; // that view cuts to the next wave on purpose
    const eye = q => { const m = cameraAt(f, c, q, undefined, hint); return [...m.eye, ...m.target]; }, p = eye(t), q = eye(t + FRAME), u = eye(t + 2 * FRAME); if (![...p, ...q, ...u].every(Number.isFinite)) { note('nan', key, 1, { ...where, what: 'camera ' + c }); continue; }
    const v = p.map((a, i) => a - 2 * q[i] + u[i]), lurch = Math.hypot(...[0, 1, 2].map(i => v[i + 3] - v[i])) / far(q.slice(0, 3), q.slice(3)) * 180 / Math.PI; most('camera lurch, degrees from one frame to the next', key, lurch); if (lurch > 0.5) note('lurch', key, lurch, { ...where, what: c });
    if (far(p, q) > 0.05) { const o = left(eye, t, t + FRAME, far); most('camera step', key, o.d); if (o.d > 0.2) note('camera jump', key, o.d, { ...where, what: c, at: o.t }); } }
  if (talk) console.log(JSON.stringify(where), '\nsection, every 10th column: x y', JSON.stringify(Array.from(a.X).flatMap((v, c) => c % 10 ? [] : [[+v.toFixed(2), +a.Y[c].toFixed(2)]])));
}
// The whole session at one setting: the longest wait for a wave worth riding, in all the water and among those the page turns to.
function session(key, n) {
  const r = random(SEED, key, 'session', n), { set, how } = n ? settings(r) : { set: {}, how: 'usual' }, f = new WaveField(atlas, key, set), end = 3600 * HOURS, good = w => w.limit >= 2 && w.L >= 0.6 * f.L && f.breakSeconds(w) - w.td * w.tu >= 3; tick('sessions', key);
  const wait = (first, next) => { let last = 0, gap = 0, at = 0, rode = 0, all = 0; for (let i = first; ; i = next(i)) { const w = f.wave(i); if (w.T < 0) continue; if (w.T > end) { if (end - last > gap) { gap = end - last; at = last; } return { gap, at, share: rode / Math.max(1, all) }; } all++; if (!good(w)) continue; rode++; if (w.T - last > gap) { gap = w.T - last; at = last; } last = w.T; } };
  for (const [what, o] of [['in the water', wait(0, i => i + 1)], ['watched', wait(0, i => waveAfter(f, i))]]) { most(`longest wait ${what}, minutes`, key, o.gap / 60); if (!n) most(`longest wait ${what} with the usual sliders, minutes`, key, o.gap / 60); if (o.gap > GAP * 60) note('dry', key, o.gap / 60, { n, how, set, what, from: Math.round(o.at), rideable: +o.share.toFixed(3) }); }
}

const start = Date.now(), over = () => Date.now() - start > LIMIT; let n = ONLY >= 0 ? ONLY : 0;
const go = (kind, fn, key, i) => { try { fn(key, i, ONLY >= 0); } catch (e) { note('nan', key, 1, { n: i, what: `${kind}: ${e.stack.split('\n').slice(0, 3).join(' ')}` }); } };
for (; n < MOMENTS && !over(); n++) for (const k of KEYS) { go('moment', moment, k, n); if (ONLY < 0 && n % 20 === 0) go('session', session, k, n / 20); }
let bad = 0; const line = (k, v) => console.log(k.padEnd(56), KEYS.map(q => `${q} ${v[q] === undefined ? '-' : +(+v[q]).toPrecision(3)}`).join('   '));
console.log(`soak: seed ${SEED}, ${n} of ${MOMENTS} moments a break, ${((Date.now() - start) / 1000).toFixed(0)} s; sliders ${JSON.stringify(ENDS)}`); for (const [k, v] of Object.entries(count)) line(k, v); for (const [k, v] of Object.entries(stat)) line('largest ' + k, v);
for (const [kind, by] of Object.entries(found)) for (const [key, o] of Object.entries(by)) { const worst = o.worst[0].size, fail = kind === 'fold' ? worst > 0.02 || o.n > 0.004 * count.sections[key] && o.n > 2 : kind === 'jump' ? worst > 0.02 : kind === 'jagged' ? o.n > 0.01 * count['sections before clock -3'][key] : true; bad += fail; console.log(`${fail ? 'FAIL' : 'note'} ${kind} ${key}: ${o.n} times (${o.usual} with the usual sliders), worst ${worst.toPrecision(3)}`); for (const w of o.worst.slice(0, 3)) console.log('   ', JSON.stringify(w)); }
if (arg('json', '')) writeFileSync(arg('json', ''), JSON.stringify({ seed: SEED, moments: n, count, stat, found }, null, 1)); console.log(bad ? `${bad} kinds of failure` : 'nothing failed'); process.exit(bad ? 1 : 0);
