// Behind the boat, reached from the menu of another place as a player does: the boat and its rope are there when he is, not only when the page opens at that place. node tests/play/wakemenu.browser.mjs   (SHOTS=dir keeps a picture)
import { launch, serve } from '../browser/cdp.mjs'; const S = process.env.SHOTS, s = await serve(), b = await launch({ width: 390, height: 844, mobile: true, dpr: 1 }), ev = b.evaluate; let bad = 0; const ok = (v, what) => { console.log(v ? 'ok  ' : 'BAD ', what); if (!v) bad++; };
await b.goto(s.url + 'play.html?page=setup&quality=low&dpr=0.4&place=open&kind=wing'); await b.until('window.play && play.loaded && play.dressed', 180000); const boat = 'play.engine.extras.find(e => e.tie && e.hold)';
ok(await ev(`!${boat}.made && !${boat}.on`), 'at another place the boat is not built');
await ev(`document.querySelector('#places [data-k=boat]').click()`); let early = false; for (let i = 0; i < 1200; i++) { const q = await ev(`({ on: ${boat}.on, made: ${boat}.made, there: play.pick.place === 'boat' && !play.going && !play.later })`); if (q.on && !q.made) early = true; if (q.there) break; await new Promise(r => setTimeout(r, 100)); }
ok(await ev(`play.pick.place === 'boat' && ${boat}.on && ${boat}.made`), 'he is behind the boat, and it is built'); ok(!early, 'at no moment its wave without it');
if (S) { await new Promise(r => setTimeout(r, 1500)); await b.shot(`${S}/wakemenu.png`); }
ok(!b.errors.length, 'no error on the page ' + b.errors.join(' ').slice(0, 300)); await b.close(); s.stop(); process.exit(bad ? 1 : 0);
