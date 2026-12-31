// Both pages start at every grade of graphics, on every break: the shaders are other text at each grade, so each has to be compiled once. node tests/browser/starts.mjs [play|lab]     about 5 min on a slow machine
import { launch, serve } from './cdp.mjs';
const s = await serve(), which = process.argv[2]; let bad = 0;
const pages = [...which === 'lab' ? [] : ['high', 'low', 'medium'].map(q => ['play.html', q, 'window.play && play.frames > 2 && play.loaded', 'play.engine']), ...which === 'play' ? [] : ['high', 'low', 'medium'].map(q => ['index.html', q, 'window.wave && wave.frames > 2', 'wave.engine'])];
for (const [page, q, up, engine] of pages) for (const k of q === 'high' ? ['pipeline', 'teahupoo', 'mavericks', 'nazare', 'steamer', 'open'] : ['pipeline']) {
  const b = await launch({ width: 200, height: 160, dpr: 1 }); let say = '';
  try { await b.goto(`${s.url}${page}?quality=${q}&dpr=0.2&break=${k}${page === 'index.html' ? '&cam=follow' : ''}`); await b.until(up, 150000); say = b.errors.join(' | ') || await b.evaluate(`(e => { const n = e.gl.getError(); return n ? 'graphics error ' + n : e.q.name && e.q.name !== '${q}' ? 'grade is ' + e.q.name : ''; })(${engine})`); } catch (e) { say = e.message + ' ' + b.errors.join(' | '); }
  if (say) bad++; console.log(say ? 'FAIL' : 'ok  ', page, q, k, say.slice(0, 300)); await b.close();
}
s.stop(); process.exit(bad ? 1 : 0);
