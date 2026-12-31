import test from 'node:test'; import assert from 'node:assert/strict'; import { deepen, readFloor, peelLine } from '../tools/floor.mjs'; import { SeaFloor, FLOORS, MATERIALS, ORIGINS, FLOOR_CH, TILE, makeTile } from '../src/floor.js'; import { field, KEYS } from './helpers.mjs';
const data = readFloor(), map = k => new SeaFloor(data, k, { at: [0, 0], turn: 0, tide: 0 }), game = k => new SeaFloor(data, k), name = (f, x, z) => MATERIALS[f.material(x, z)], from = (f, x, z) => ORIGINS[f.origin(x, z)];
const close = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol, `${what}: ${got.toFixed(2)}, expected ${want} +- ${tol}`);
test('every break has a finite seafloor and a place on its map', () => {
  for (const k of KEYS) { const f = game(k), b = data.breaks[k]; assert.ok(FLOORS[k] && data.info.sources[b.source].licence); for (const l of b.layers) { assert.equal(l.data.length, l.w * l.h * FLOOR_CH); assert.ok(l.data.every(Number.isFinite)); assert.ok(l.top < (['steamer', 'jaws', 'waimea'].includes(k) ? 100 : 60)); } assert.ok(f.inside(0, 0)); for (let i = 0; i < 500; i++) assert.ok(Number.isFinite(f.height(Math.sin(i) * 3000, Math.cos(i * 1.7) * 3000))); }
});
test('detail patterns are repeatable, level, rms 1 and seamless', () => {
  for (const k of KEYS) { const s = data.breaks[k].tile, a = makeTile(s), b = makeTile(s); assert.deepEqual(a, b); for (let c = 0; c < 2; c++) { let m = 0, e = 0, seam = 0, inner = 0; for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) { const v = a[(j * TILE + i) * 2 + c]; m += v; const d = Math.abs(v - a[(j * TILE + (i + 1) % TILE) * 2 + c]); inner += d; if (i === TILE - 1) seam += d; e += v * v; } assert.ok(Math.abs(m / TILE ** 2) < 0.02); assert.ok(e / TILE ** 2 > 0.95 && e / TILE ** 2 < 1.7); assert.ok(seam / TILE < 2 * inner / TILE ** 2); } }
});
test('depths agree with points read off the original surveys', () => { // map coordinates: x, z, depth, tolerance; tolerances allow for the coarser map and the invented detail
  const points = {
    mavericks: [[14, -14, 5.8, 1], [10, 0, 6.6, 1], [45, 0, 16.7, 1.3], [-200, 0, 16.9, 1.2], [110, 0, 11.8, 1.5], [0, 250, 23.3, 1], [0, 400, 24.6, 0.5], [-400, 270, 27.9, 0.6], [0, -250, 11, 1.2]],
    pipeline: [[0, 107, 6.9, 1], [0, 255, 6.9, 1], [0, 0, 3.4, 0.5], [40, 0, 2.5, 0.5], [-100, 0, 6.6, 0.5], [-200, -100, 11.7, 0.5], [-200, 20, 7.9, 0.5], [170, -100, -3.9, 0.4], [120, -200, 1.7, 0.4], [60, -280, 3.6, 0.5], [20, -340, 4.5, 0.5]],
    teahupoo: [[-41, -8, 6.8, 1], [-141, -8, 8.6, 1.2], [-241, -8, 24, 2], [-341, -8, 54, 3], [-41, -58, 13, 1.5], [-41, 42, 3, 0.3]], // the last one is on the platform, whose depth is made by hand: see deepen() in tools/floor.mjs
    nazare: [[0, 0, 16.5, 0.5], [-1000, 0, 27, 1], [200, 0, 12, 0.5], [400, 0, 8.6, 0.5], [600, 0, 5.4, 0.8]],
  };
  assert.ok(data.breaks.pipeline.layers[0].kind.every(v => v >> 2 === 0), 'all of the Pipeline map is surveyed'); // the last four Pipeline points are in the corner the prepared grid left out
  for (const [k, list] of Object.entries(points)) { const f = map(k); for (const [x, z, d, tol] of list) close(f.depth(x, z), d, tol, `${k} at ${x}, ${z}`); }
});
test('the waves start where the checked take-off points are, on swell from a sensible direction', () => {
  assert.deepEqual(FLOORS.mavericks.at, [-53, 35]); /* over the ledge, docs/FLOOR.md */ assert.deepEqual(FLOORS.teahupoo.at, [-41, -8]);
  for (const [k, lo, hi] of [['mavericks', 9, 13] /* the edge of the ledge; 16 outside it */, ['teahupoo', 5.5, 8.5], ['pipeline', 2, 4.5], ['nazare', 17, 20]]) { const d = game(k).depth(0, 0); assert.ok(d > lo && d < hi, `${k} take-off ${d}`); }
  for (const [k, lo, hi] of [['mavericks', 265, 295], ['teahupoo', 180, 240], ['pipeline', 285, 320], ['nazare', 275, 315]]) { const from = data.breaks[k].x + FLOORS[k].turn + 180; assert.ok(from >= lo && from <= hi, `${k} swell from ${from}`); }
  for (const k of KEYS) for (const [x, z] of peelLine(field(k, { sets: 0 }))) assert.ok(game(k).depth(x, z) > 1, `${k}: the lip starts to throw on dry ground at ${x}, ${z}`);
});
test('turning, moving and tide do what they say', () => {
  const a = new SeaFloor(data, 'pipeline', { at: [10, -20], turn: 90, tide: 0 }), m = map('pipeline'); close(a.height(30, 5), m.height(10 - 5, -20 + 30), 1e-6, 'quarter turn');
  const t = new SeaFloor(data, 'pipeline', { ...FLOORS.pipeline, tide: 0.5 }); close(t.depth(-50, 20) - game('pipeline').depth(-50, 20), 0.5, 1e-9, 'tide'); assert.throws(() => new SeaFloor(data, 'nowhere'));
});
test('normals follow the ground and the fine box joins without a step', () => {
  for (const k of KEYS) { const f = game(k); for (let i = 0; i < 400; i++) { const x = Math.sin(i * 1.3) * 300, z = Math.cos(i * 2.1) * 300, n = f.normal(x, z); close(Math.hypot(...n), 1, 1e-9, 'length'); assert.ok(n[1] > 0); close(-n[0] / n[1], f.height(x + 0.5, z) - f.height(x - 0.5, z), 1e-6, 'slope'); } }
  for (const k of ['mavericks', 'nazare']) { const f = map(k), l = f.fine, step = (x, z, a, b) => Math.abs(f.height(x + a, z + b) - f.height(x - a, z - b)); for (let q = 1; q < 100; q++) { const x = l.x0 + (l.w - 1) * l.cell * q / 100, z = l.z0 + (l.h - 1) * l.cell * q / 100; for (const [X, Z, a, b] of [[l.x0, z, 1e-3, 0], [l.x0 + (l.w - 1) * l.cell, z, 1e-3, 0], [x, l.z0, 0, 1e-3], [x, l.z0 + (l.h - 1) * l.cell, 0, 1e-3]]) assert.ok(step(X, Z, a, b) < 0.03, `${k} step at ${X}, ${Z}`); } }
});
test('Mavericks: rocks stand inshore to the left, Sail Rock about 10 m, and the unsurveyed strip is marked and rough', () => {
  const m = map('mavericks'), g = game('mavericks'); let sail = 0; for (let x = 350; x < 380; x += 0.5) for (let z = -148; z < -108; z += 0.5) sail = Math.max(sail, m.height(x, z)); assert.ok(sail > 9.5 && sail < 11, `Sail Rock ${sail}`);
  for (const [x, z, top] of [[326, -118, 5.2], [400, -171, 3.2], [396, -139, 3.1], [356, -92, 2.5], [411, -163, 2.1], [464, -61, 1.3]]) { let h = -9; for (let a = -4; a <= 4; a += 0.5) for (let b = -4; b <= 4; b += 0.5) h = Math.max(h, m.height(x + a, z + b)); close(h, top, 0.6, `rock at ${x}, ${z}`); }
  for (let x = 0; x < 350; x += 4) for (let z = -300; z < 300; z += 4) assert.ok(g.height(x, z) < 0, `dry ground at ${x}, ${z}, seaward of the rocks`); // nearest rock is about 370 m in
  let dry = 0; for (let x = 370; x < 530; x++) for (let z = -220; z < -80; z++) if (g.height(x, z) > 0.8) dry++; assert.ok(dry > 800 && dry < 6000, `${dry} m2 of rock`);
  assert.equal(from(m, 300, -100), 'interpolated'); assert.equal(from(m, 0, 0), 'surveyed'); assert.equal(from(m, 366, -130), 'handmade'); assert.equal(name(m, 0, 400), 'sand'); assert.notEqual(name(m, 0, 0), 'sand');
  const rough = (x0, x1, z0, z1, want) => { let e = 0, n = 0; for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += 2) { if (want && from(m, x, z) !== want) continue; const c = (m.height(x - 6, z) + m.height(x + 6, z) + m.height(x, z - 6) + m.height(x, z + 6)) / 4 - m.height(x, z); e += c * c; n++; } return Math.sqrt(e / n); };
  const strip = rough(250, 330, -110, -30, 'interpolated'), reef = rough(120, 200, 0, 80), sand = rough(0, 80, 330, 400); assert.ok(strip > 0.4 * reef && strip < 1.3 * reef, `strip ${strip}, reef ${reef}`); assert.ok(sand < 0.1 * reef);
});
test('Teahupo\'o platform holds water; Nazare has a bar, a canyon edge and a stack', () => {
  const t = map('teahupoo'); let lo = 9, hi = -9; for (let x = 120; x < 420; x += 5) for (let z = 0; z < 400; z += 5) { const d = t.depth(x, z); lo = Math.min(lo, d); hi = Math.max(hi, d); } assert.ok(lo > 0 && hi < 3.2, `platform ${lo}..${hi}`); assert.equal(from(t, 250, 100), 'handmade'); assert.equal(from(t, -650, 0), 'estimated');
  const n = map('nazare'); let edge = 0; for (let z = 700; z < 1000 && !edge; z += 5) if (n.depth(0, z + 20) - n.depth(0, z) > 20) edge = z; assert.ok(edge >= 790 && edge <= 860, `canyon edge at ${edge}`); assert.ok(n.depth(0, 700) < 27);
  assert.ok(n.depth(812, 420) > 2); let top = 0; for (let x = 795; x < 830; x++) for (let z = 350; z < 386; z++) top = Math.max(top, n.height(x, z)); assert.ok(top > 14 && top < 32, `stack ${top}`);
  const across = d => { let s = 0; for (let z = -500; z < -100; z += 10) { let x = 500; while (n.height(x, z) < 0) x++; s += n.depth(x - d, z) / 40; } return s; }; assert.ok(across(42) - across(85) > 0.05, 'the trough is deeper than the bar outside it');
});
test('a body dropped on, or washed sideways into, any rock stays outside it', () => {
  const f = game('mavericks'), r = 0.4, n = [0, 1, 0]; let spots = 0;
  const push = p => { for (let i = 0; i < 8; i++) { const d = f.hit(p[0], p[1], p[2], r, n); if (d < 1e-3) break; for (let k = 0; k < 3; k++) p[k] += n[k] * d; const into = p[3] * n[0] + p[4] * n[1] + p[5] * n[2]; if (into < 0) for (let k = 0; k < 3; k++) p[3 + k] -= into * n[k]; } };
  const run = (p, steps, g) => { for (let i = 0; i < steps; i++) { p[4] -= g / 60; for (let k = 0; k < 3; k++) p[k] += p[3 + k] / 60; push(p); assert.ok(p.every(Number.isFinite)); const h = f.height(p[0], p[2]); assert.ok(p[1] > h, `centre ${(h - p[1]).toFixed(2)} m inside rock at ${p.slice(0, 3)}`); } };
  for (let x = 368; x < 530; x += 4) for (let z = -230; z < -80; z += 4) { const h = f.height(x, z); if (h < 0.5) continue; spots++; run([x, h + 3, z, 0, 0, 0], 150, 9.81); }
  assert.ok(spots > 80, `${spots} rock spots`); for (let z = -200; z < -90; z += 3) run([355, -0.2, z, 12, 0, 0], 600, 0); assert.ok(f.solid(419, 1, -165) && !f.solid(419, 30, -165));
});
test('Pipeline breaks over enough water, and Backdoor ends before the sand', () => {
  const at = kind => { const f = field('pipeline', { kind }); f.floor = game('pipeline'); return f; }, mid = l => l.sort((a, b) => a - b)[l.length >> 1], F = at('first'), B = at('backdoor'), deep = []; let least = 99;
  for (let i = 2; i < 30; i++) { const w = F.wave(i); for (let d = 0; d < 0.9 * w.reach; d += 10) { const z = w.zp + w.dir * d; let t = w.T; for (let k = 0; k < 8; k++) t -= F.clock(w, z, t).tau * w.tu; deep.push(F.floor.depth(F.crestX(w, z, t, {}), z)); } const b = B.wave(i); for (let d = 0; d < 0.9 * b.reach; d += 5) { const z = b.zp + b.dir * d; let t = b.T; for (let k = 0; k < 8; k++) t -= B.clock(b, z, t).tau * b.tu; least = Math.min(least, B.floor.depth(B.crestX(b, z, t, {}) + 0.63 * b.L, z)); } }
  console.log(`# First Reef ${mid(deep).toFixed(1)} m; Backdoor's lip lands in ${least.toFixed(1)} m at least`); assert.ok(mid(deep) > 3.5, `${mid(deep)}`); assert.ok(least > 1.2, `${least}`);
});
// The last lips off the end of the reef fall late and far in (passing() and EARLY in src/field.js).
test('no lip more than half a metre high is thrown onto the sand at Pipeline, to the very end of the reef', () => { const o = {}; let least = 99; for (const kind of ['first', 'backdoor', 'small']) for (const s of [{}, { size: 1.45, seed: 5 }, { size: 0.5, seed: 6 }]) { const f = field('pipeline', { ...s, kind }), F = game('pipeline');
  for (let i = 2; i < 22; i++) { const w = f.wave(i); for (let d = 0; d < 1.4 * w.reach; d += 4) { const z = w.zp + w.dir * d; let t = w.T - 2; for (; t < w.T + 30; t += 0.1) if (f.clock(w, z, t, o).te >= w.td) break; if (t >= w.T + 30 || 0.5 * w.L * o.amp < 0.5) continue; const h = F.depth(f.crestX(w, z, t) + 0.63 * w.L, z); least = Math.min(least, h); assert.ok(h > 0, `${kind} ${JSON.stringify(s)} wave ${i}, ${d} m along: ${h.toFixed(2)} m of water under a lip ${(0.5 * w.L * o.amp).toFixed(1)} m high`); } } } console.log(`# least water under a falling lip: ${least.toFixed(2)} m`); });
test('seaward of the two lines nobody asks for the depth: there is no shallow water there, and most of the deep water by the break lies there', () => {
  for (const [k, need, least] of [['mavericks', 10.5, 0.5], ['nazare', 10.7, 0.8], ['pipeline', 22, 0], ['teahupoo', 36, 0]]) { const f = game(k), [a, b, c, d] = f.deepLines(need); let deep = 0, out = 0; for (let x = -1500; x < 1500; x += 19) for (let z = -1500; z < 1500; z += 19) { const h = -f.height(x, z), past = x < Math.max(a + b * z, c + d * z); if (past) assert.ok(h > need - 0.5, `${k}: ${h.toFixed(1)} m at ${x} ${z}`); if (h > need && Math.abs(z) < 500 && x > -300 && x < 500) { deep++; out += past; } } assert.ok(out >= least * deep, `${k}: ${out} of ${deep}`); }
});
test("Teahupo'o's platform is as deepen() makes it, and that lowers nothing past the 3 m the sources allow", () => { const g = readFloor().breaks.teahupoo.layers[0], had = Float32Array.from({ length: g.w * g.h }, (_, i) => g.data[i * 4]);
  const again = deepen({ ...g, d: had.slice() }).d; assert.ok(again.every((v, i) => Math.abs(v - had[i]) < 0.06)); const all = deepen({ ...g, d: had.map(v => Math.max(v, -1)) }).d; assert.ok(Math.min(...all) >= -3.001); });
