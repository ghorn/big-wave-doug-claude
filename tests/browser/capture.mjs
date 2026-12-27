// node tests/browser/capture.mjs OUTDIR "break=pipeline&cam=follow&t=20" ["..."]   (SIZE=1280x720 DPR=1)
import { launch, serve } from './cdp.mjs'; import { mkdirSync } from 'fs';
const [out, ...views] = process.argv.slice(2), [w, h] = (process.env.SIZE || '1280x720').split('x').map(Number); mkdirSync(out, { recursive: true });
// Each view is drawn once and frozen (hold=1); views are shared between JOBS browsers.
const jobs = Math.min(views.length, +(process.env.JOBS || 3)), s = await serve(), todo = [...views]; let bad = 0;
await Promise.all(Array.from({ length: jobs }, async () => { const b = await launch({ width: w, height: h, dpr: +(process.env.DPR || 1) });
  try { for (let v; (v = todo.shift());) { const q = new URLSearchParams(v), name = q.get('name') || [q.get('break'), q.get('cam'), q.get('t')].filter(Boolean).join('-'), t0 = Date.now(); await b.goto('about:blank'); await b.goto(`${s.url}?paused=1&hold=1&${v}`); await b.until('window.wave && window.wave.hold'); await b.shot(`${out}/${name}.jpg`); console.log(name, Date.now() - t0 + 'ms', process.env.VERBOSE ? JSON.stringify(await b.evaluate('window.wave.engine.stats')) : ''); } }
  catch (e) { bad++; console.error(e.message); } finally { await b.close(); } }));
s.stop(); process.exit(bad ? 1 : 0);
