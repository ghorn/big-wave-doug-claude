// Every craft's ride is ended by hand, and the page after it must come without an error: it was stuck from 46.2 to 47.2, for a place in craft.html was missing. node tests/browser/craftend.mjs [folder for pictures] [craft ...]
import { launch, serve } from './cdp.mjs'; const [, , out, ...some] = process.argv, s = await serve(); let bad = 0;
for (const c of some.length ? some : ['kayak', 'efoil', 'ski', 'sail', 'skiff', 'cat', 'foiler']) {
  const b = await launch({ width: 844, height: 390, mobile: true, dpr: 1 }), ev = x => b.evaluate(x);
  try {
    await b.goto(s.url + `craft.html?craft=${c}&place=open&quality=low&dpr=0.3`); await b.until('window.craft?.ready', 240000); await ev(`window.wrong=[];addEventListener('error',e=>wrong.push(e.message));craft.run.over='fell';0`);
    await b.until(`!document.getElementById('card').hidden||wrong.length`, 60000); const [t, l, wrong] = JSON.parse(await ev(`JSON.stringify([craft.state,document.querySelector('#card h2').textContent,wrong])`)), good = t === 'over' && l && !wrong.length;
    if (out) await b.shot(`${out}/craftend-${c}.jpg`); console.log(good ? 'ok  ' : 'FAIL', c, l, wrong[0] || ''); if (!good) bad++;
  } catch (e) { bad++; console.log('FAIL', c, e.message); } await b.close();
}
s.stop(); console.log(bad ? `${bad} failed` : 'all well'); process.exit(bad ? 1 : 0);
