// Old white water, some seconds after the lip has landed: pictures from the side and from the front, and how steep its front is.
//   node tools/oldbore.mjs OUT                    pictures of this checkout, OUT/rincon-4-side.jpg and so on
//   node tools/oldbore.mjs OUT ../before          the same waves at the same moments in another checkout
//   PLACES=rincon,steamer AGES=4,8,12 node tools/oldbore.mjs OUT
//   node tools/oldbore.mjs --slope [ROOT]         no pictures: a line through the upper 80 % of the front, as Carini measured it (2019, table 2.1: median 12 to 16 degrees, 95th percentile 22 to 27)
import { resolve } from 'path'; import { pathToFileURL } from 'url'; import { mkdirSync } from 'fs';
const slope = process.argv[2] === '--slope', OUT = slope ? '' : resolve(process.argv[2] || 'oldbore'), root = resolve(process.argv[3] || '.'), from = f => import(pathToFileURL(root + '/' + f).href), PLACES = (process.env.PLACES || 'rincon,steamer,pipeline').split(','), AGES = (process.env.AGES || '4,8,12').split(',').map(Number);
// The highest broken water of wave i on the line z at time t
const TOP = (F, i, z, t) => { let m = null; for (let x = -150; x < 500; x += 1) for (const s of F.layers(x, z, t)) if (s.up && s.wave === i && s.turbulence > 0.2 && (!m || s.y > m.y)) m = { x, y: s.y, t, z, age: s.tau - s.td }; return m; };
if (slope) {
  const { field } = await from('tests/helpers.mjs'), D = 180 / Math.PI, BANDS = [[1, 2], [2, 4], [4, 7], [7, 14]];
  for (const place of PLACES) { const F = field(place), L = F.def.scale, got = BANDS.map(() => []), up = (x, z, t) => { let y = -99; for (const s of F.layers(x, z, t)) if (s.up) y = Math.max(y, s.y); return y; };
    for (let i = 2; i < 18; i++) for (const z of [-0.5 * L, 0, 0.5 * L, 2 * L]) for (let t = F.wave(i).T; t < F.wave(i).T + 16 * F.wave(i).tu; t += 1.7 * F.wave(i).tu) {
      const m = TOP(F, i, z, t); if (!m) continue; const P = []; for (let q = 0; q < 2.6 * L; q += 0.02 * L) P.push([q, up(m.x + q, z, t)]); const low = Math.min(...P.map(p => p[1])), H = m.y - low; if (H < 0.08 * L) continue; let steep = 0; for (let k = 2; k < P.length; k++) steep = Math.max(steep, Math.atan((P[k - 2][1] - P[k][1]) / (0.04 * L)) * D);
      let n = 0; while (n < P.length && P[n][1] > low + 0.2 * H) n++; const Q = P.slice(0, n), mx = Q.reduce((a, p) => a + p[0], 0) / n, my = Q.reduce((a, p) => a + p[1], 0) / n; let a = 0, b = 0; for (const p of Q) { a += (p[0] - mx) * (p[1] - my); b += (p[0] - mx) ** 2; } if (n > 2) BANDS.forEach(([lo, hi], k) => { if (m.age >= lo && m.age < hi) got[k].push([Math.atan(-a / b) * D, steep]); }); }
    const at = (a, k, p) => { const s = a.map(v => v[k]).sort((x, y) => x - y); return s.length ? s[Math.floor(p * (s.length - 1))].toFixed(0) : '-'; };
    console.log(place.padEnd(10), BANDS.map(([lo, hi], k) => `${lo} to ${hi} units after the landing: ${at(got[k], 0, 0.05)} ${at(got[k], 0, 0.5)} ${at(got[k], 0, 0.95)}, steepest ${at(got[k], 1, 0.5)}`).join(' | ')); }
  console.log('degrees: 5th percentile, median, 95th percentile; steepest: median of the steepest place');
} else {
  mkdirSync(OUT, { recursive: true }); const { launch, serve } = await from('tests/browser/cdp.mjs'), s = await serve(), b = await launch({ width: 1000, height: 460, dpr: 1 });
  for (const place of PLACES) {
    await b.goto(s.url + `index.html?bare&map=0&paused&break=${place}`); await b.until('window.wave && wave.frames > 3', 240000); await b.evaluate(`document.head.insertAdjacentHTML('beforeend', '<style>body > :not(canvas):not(:has(canvas)) { visibility: hidden !important }</style>')`);
    const found = await b.evaluate(`(() => { const F = wave.engine.field, L = F.def.scale, TOP = ${TOP}; return ${JSON.stringify(AGES)}.map((s, k) => { for (let i = 3 + k; i < 16; i++) { const w = F.wave(i), z = 0.6 * L; if (w.limit < 2) continue; let t0 = 0; for (let t = w.T; t < w.T + 12 * w.tu && !t0; t += 0.25) { const m = TOP(F, i, z, t); if (m && m.age >= 0) t0 = t - m.age * w.tu; } if (!t0) continue; const m = TOP(F, i, z, t0 + s); if (m) return { ...m, i, s, L }; } return null; }); })()`);
    for (const f of found) { if (!f) { console.log(place, 'none so old'); continue; } console.log(place, `wave ${f.i}, ${f.s} s after the landing (${f.age.toFixed(1)} units), ${f.y.toFixed(1)} m high`); const k = Math.max(0.7, f.y / 1.9);
      for (const [v, eye, at] of [['side', [f.x + 5 * k, 1.7 * k, f.z - 11 * k], [f.x + 2 * k, 0.7 * k, f.z]], ['front', [f.x + 17 * k, 1.8 * k, f.z], [f.x, 0.7 * k, f.z]]]) {
        await b.evaluate(`(() => { wave.view = () => { wave.engine.focusZ = ${f.z}; return { eye: ${JSON.stringify(eye)}, target: ${JSON.stringify(at)}, fov: 40, dry: true }; }; wave.state.focus = undefined; wave.state.t = ${f.t}; wave.hold = false; wave.f0 = wave.frames; })()`); await b.until('wave.frames > wave.f0 + 2', 120000); await b.shot(`${OUT}/${place}-${f.s}-${v}.jpg`); } } }
  if (b.errors.length) console.log('errors', b.errors.join().slice(0, 400)); await b.close(); s.stop(); process.exit(0);
}
