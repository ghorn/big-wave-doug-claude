// Every button of the title page and of the pause page lies fully inside the page, without scrolling, also on a tablet lying down: there Play once hung over the lower edge.
//   node tests/browser/buttons.mjs [1366x992,390x844]     SHOTS=folder keeps pictures
import { launch, serve } from './cdp.mjs';
const SIZES = (process.argv[2] || '1366x992,1366x1024,1024x1334,844x390,390x844,320x568').split(',').map(v => v.split('x').map(Number)), nap = ms => new Promise(r => setTimeout(r, ms)), shots = process.env.SHOTS;
const s = await serve(), b = await launch({ width: 390, height: 844, mobile: true, dpr: 1 }); let bad = 0; const check = (name, good, why = '') => { if (!good) bad++; console.log(good ? 'ok  ' : 'FAIL', name + (good ? '' : ': ' + why)); };
// Each one that is shown, against the window and against whatever cuts it off on the way there
const look = root => b.evaluate(root => { const out = [], names = []; for (const e of document.querySelectorAll(root + ' button')) { if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const r = e.getBoundingClientRect(), name = e.id || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20); names.push(name); let l = 0, t = 0, w = innerWidth, h = innerHeight;
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p), q = p.getBoundingClientRect(); if (c.overflowX !== 'visible') { l = Math.max(l, q.left); w = Math.min(w, q.right); } if (c.overflowY !== 'visible') { t = Math.max(t, q.top); h = Math.min(h, q.bottom); } }
  if (r.width < 1 || r.height < 1 || r.left < l - 1 || r.top < t - 1 || r.right > w + 1 || r.bottom > h + 1) out.push(`${name} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] in [${[l, t, w, h].map(Math.round)}]`); } return { names, out }; }, root);
const all = async (page, root, must) => { for (const [w, h] of SIZES) { await b.size(w, h); await nap(700); const { names, out } = await look(root); if (shots) await b.shot(`${shots}/${page}-${w}x${h}.png`); check(`${page} ${w}x${h}: ${names.length} buttons, all inside`, !out.length && must.every(m => names.includes(m)), out.join('; ') || 'missing: ' + must.filter(m => !names.includes(m))); } await b.size(390, 844); await nap(300); };
try {
  await b.goto(s.url + 'play.html?quality=low&dpr=0.2&place=steamer&kind=surf&start=tow'); await b.until('window.play && play.frames > 2 && play.loaded && play.dressed', 240000); await nap(800);
  await all('title', '#title', []);
  await b.evaluate("play.pick.known = { surf: true }; document.getElementById('go').click()"); await b.until("['ready', 'ride'].includes(play.game.state)", 240000); await b.evaluate("play.game.state === 'ready' && document.getElementById('begin').click()"); await b.until("play.game.state === 'ride'", 60000);
  await b.evaluate("document.getElementById('pause').click()"); await b.until("document.body.classList.contains('paused')", 20000); await nap(600); await all('pause', '#paused', ['resume', 'quit', 'again', 'toHome', 'optPause']);
} catch (e) { check('it ran to its end', false, e.message.slice(0, 400)); }
await b.close(); s.stop(); console.log(bad ? bad + ' bad' : 'all good'); process.exit(bad ? 1 : 0);
