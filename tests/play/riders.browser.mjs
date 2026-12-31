// The rider menu in a real page: everyone in the list can be put on the board, is kept, and the menu fits. node tests/play/riders.browser.mjs
import { GEAR } from '../../src/ride/index.js'; import { launch, serve } from '../browser/cdp.mjs'; import { RIDERS, offered, FIRST_RIDER } from '../../src/play/riders.js'; const LIST = offered(GEAR.surf); const s = await serve(); let bad = 0; const check = (n, c, x = '') => { console.log(c ? 'ok  ' : 'FAIL', n, x); if (!c) bad++; }, open = 'window.play && play.frames > 2 && play.dressed && play.loaded';
for (const [w, h] of [[390, 844], [844, 390], [320, 568]]) {
  const b = await launch({ width: w, height: h, mobile: true, dpr: 1 }), ev = x => b.evaluate(x), at = `${w}x${h}: `;
  try {
    await b.goto(s.url + 'play.html?page=setup&quality=low&dpr=0.25'); await b.until(open, 240000); await ev('play.setup.go("rider")'); check(at + 'the first one rides until another is chosen', await ev('play.cast.on') === FIRST_RIDER);
    const r = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('#riders button')].map(e => { const r = e.getBoundingClientRect(); return { k: e.dataset.k, h: r.height, in: r.left >= 0 && r.right <= innerWidth, fits: e.scrollWidth <= e.clientWidth + 1 }; }))`)); check(at + 'all are there, big enough for a thumb, and no name is cut', r.length === LIST.length && r.every(x => x.h >= 44 && x.in && x.fits), JSON.stringify(r)); check(at + 'Ride is in the picture', await ev('document.getElementById("go").getBoundingClientRect().bottom <= innerHeight'));
    if (w !== 390) continue;
    for (const k of [...LIST.filter(k => k !== FIRST_RIDER), FIRST_RIDER]) { await ev(`document.querySelector("#riders [data-k=${k}]").click()`); await b.until(`play.cast.on === "${k}"`, 240000); check(k + ' is on the board', await ev('play.gear.man.rider') === k); check(k + ' is the one that is lit', await ev('document.querySelector("#riders [aria-pressed=true]").dataset.k') === k); }
    const last = LIST.at(-1); await ev(`document.querySelector("#riders [data-k=${last}]").click()`); await b.goto(s.url + 'play.html?quality=low&dpr=0.25'); await b.until(open, 240000); check('and is there again the next time', await ev('play.cast.on') === last);
  } catch (e) { check(at + 'no error', false, e.stack || e); } finally { await b.close(); }
}
s.stop(); console.log(bad ? `${bad} failed` : 'all good'); process.exit(bad ? 1 : 0);
