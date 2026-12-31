// Every place there is, opened once by its address on play.html and on craft.html, each in a page of its own: the first picture has to come, of that place, and nothing on the page may go wrong on the way.
// A part missing from play.html kept the game from loading while all tests without a browser were green (31 December 2026).
//   node tests/browser/places.mjs [--page play|craft] [--only jaws,open] [--craft kayak] [--jobs 2] [--shots folder]     In software a place takes 10 to 40 s
import { mkdirSync } from 'fs'; import { serve, launch } from './cdp.mjs'; import { places } from '../../src/play/places.js';
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, only = arg('--only')?.split(','), page = arg('--page'), craft = arg('--craft') || 'efoil', shots = arg('--shots'); if (shots) mkdirSync(shots, { recursive: true });
const list = places(), unknown = only?.filter(k => !list.some(p => p.key === k)) || []; if (unknown.length || page && !['play', 'craft'].includes(page)) { console.log('no such place or page: ' + [...unknown, page || ''].join(' ')); process.exit(2); } // or it would test nothing and be green
const PAGES = { // address, when the first picture is there, and which water is drawn
  play: [k => `play.html?place=${k}`, 'window.play?.loaded && play.dressed && play.frames > 1', 'play.engine.field.key'],
  craft: [k => `craft.html?craft=${craft}&place=${k}`, 'window.craft?.ready', 'craft.engine.field.key'] };
const s = await serve(), jobs = Object.keys(PAGES).filter(k => !page || k === page).flatMap(k => list.filter(p => !only || only.includes(p.key)).map(p => [k, p, k === 'craft' && p.made ? 'open' : p.use /* no craft is offered in the canal: there she comes to the open ocean */])), n = jobs.length; let bad = 0;
await Promise.all(Array.from({ length: +arg('--jobs') || 1 }, async () => { for (let job; (job = jobs.shift());) {
  const [k, p, water] = job, [url, there, which] = PAGES[k], b = await launch({ width: 390, height: 844, mobile: true, dpr: 1 }), t0 = Date.now(); let why = '';
  try { await b.goto(`${s.url}${url(p.key)}&quality=low&dpr=0.25`); await b.until(there, 240000); await new Promise(r => setTimeout(r, 1000)); /* what comes just after the first picture */ const is = await b.evaluate(which); if (is !== water) why = `it is another place: ${is}`; if (shots) await b.shot(`${shots}/${k}-${p.key}.jpg`); } catch (e) { why = e.message; }
  why ||= b.errors.join(' | '); if (why) bad++; console.log(why ? 'FAIL' : 'ok  ', k, p.key, `${((Date.now() - t0) / 1000).toFixed(0)} s`, why.slice(0, 400)); await b.close(); } }));
s.stop(); console.log(bad ? `${bad} of ${n} failed` : `all ${n} well`); process.exit(bad ? 1 : 0);
