// The cards of the open water spots, with everybody on every craft they can take there, as the game itself draws them (src/play/shows.js says which). About 8 minutes without a graphics card.
//   node tools/serve.mjs, or any server of this folder; then: node tools/spot-pictures.mjs http://127.0.0.1:8080/ [place,place] [rider,rider] [craft,craft]
// Needs Playwright with its Chromium. Afterwards node tools/pages.mjs, for the lists in sw.js.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; import { PEOPLED, PEOPLE } from '../src/play/shows.js';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/')('playwright')); }
const [,, url = 'http://127.0.0.1:8080/', only = '', who = '', what = ''] = process.argv, out = new URL('../src/play/pics/', import.meta.url), W = 480, H = 348, among = (all, s) => s ? s.split(',') : all;
// From where: metres ahead of him, above and to the side; the opening; what is looked at: metres over him, ahead and to the side. And s into the ride
const VIEW = { wing: [-7, 1.3, 6.5, 42, 1.35], surf: [6, 1, 6, 33, -.05], surffoil: [6, 1, 6, 35, .05], boat: [-2.5, 2.4, 9, 36, -1.9, 1.6, 0], alone: [16, 1.6, 3, 42, -.2, 40, 3], wake: [9.6, 2.4, 9.6, 41, -.4, 10, -1] }, SECS = { wing: 5, surf: 7, surffoil: 10, boat: 9 };
const browser = await chromium.launch(), wait = ms => new Promise(f => setTimeout(f, ms));
for (const place of among(Object.keys(PEOPLED), only)) {
  const page = await (await browser.newContext({ viewport: { width: 240, height: 174 }, serviceWorkers: 'block' })).newPage(), ev = x => page.evaluate(x), till = (x, s = 90) => page.waitForFunction(x, null, { timeout: 1000 * s });
  await page.goto(`${url}play.html?quality=medium&dpr=1&rider=doug&kind=surf&place=${place}`); await till('window.play && play.loaded', 150); await wait(1500);
  await ev(`(() => { const c = play.camera, u = c.update.bind(c), B = play.engine.extras.find(e => e.view && e.hold && e.cut); if (B) { const v = B.view.bind(B); B.view = (...a) => window.shoot ? null : v(...a); }
    c.update = (dt, t, s, a) => { const r = u(dt, t, s, a); if (!window.shoot) return r; const [x, y, z, f, l, dx = 0, dz = 0] = shoot, m = s.at || s.pose.rider.com, q = s.pose.board.q, h = window.straight ? 0 : Math.atan2(2 * (q[0] * q[2] - q[3] * q[1]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])), C = Math.cos(h), N = Math.sin(h), R = (a, b) => [m[0] + a * C - b * N, m[2] + a * N + b * C], e = R(x, z), g = R(dx, dz); return { ...r, eye: [e[0], m[1] + y, e[1]], target: [g[0], m[1] + l, g[1]], fov: f }; }; play.engine.gl.canvas.classList.add('themain'); })()`);
  await page.addStyleTag({ content: 'body.pure * { visibility: hidden !important; } body.pure .themain { visibility: visible !important; }' });
  // The picture as Chromium packs it: webp, w wide
  const shoot = async (view, files) => { await ev(`window.straight = ${place === 'boat'}; window.shoot = ${JSON.stringify(view)}`); await wait(3500); const png = (await page.screenshot()).toString('base64'); for (const [name, w, h, q] of files) { const b = await page.evaluate(async ([png, w, h, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, w, h); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, w, h, q]), data = Buffer.from(b, 'base64'); writeFileSync(new URL(name + '.webp', out), data); console.log(name, data.length); } };
  const one = async (rider, craft, first) => {
    await ev(`play.cast.on !== '${rider}' && document.querySelector('#riders [data-k=${rider}]').click()`); await till(`play.cast.on === '${rider}'`); await ev(`play.pick.kind !== '${craft}' && document.querySelector('#kinds [data-k=${craft}]').click()`); await wait(1500);
    await ev(`document.getElementById('go').click()`); await till(`['ride', 'ready'].includes(play.game.state) && !document.body.classList.contains('rehearsing')`); await wait(300); await ev(`play.game.state === 'ready' && document.getElementById('begin').click()`); await till(`play.game.state === 'ride'`);
    if (place === 'boat') { await wait(1200); await page.keyboard.press('Space'); await till(`play.game.mode !== 'tow'`, 20); } // he lets go, and the wave carries him
    await ev(`(() => { for (let i = 0; i < ${30 * SECS[place === 'boat' ? 'boat' : craft]} && play.game.state === 'ride'; i++) play.game.advance(1 / 30, play.input); })()`); await wait(3500);
    const is = await ev('[play.game.state, play.pick.rider, play.game.choice.kind].join()'); if (is !== `ride,${rider},${craft}`) throw new Error('not as wanted: ' + is); await ev('play.game.pause(true); document.body.classList.add("pure")'); await page.setViewportSize({ width: W, height: H });
    await shoot(VIEW[place === 'boat' ? 'boat' : craft], [[`place-${place}-${craft}-${rider}`, W, H, .66]]); if (first) await shoot(VIEW[place === 'boat' ? 'wake' : 'alone'], [['place-' + place, 352, 256, .7], ['large/place-' + place, W, H, .74]]);
  };
  const home = async () => { await ev('window.shoot = null; document.body.classList.remove("pure"); play.game.state !== "home" && document.getElementById("quit").click()'); await page.setViewportSize({ width: 240, height: 174 }); await till(`play.game.state === 'home'`, 20); await wait(700); };
  let first = !who || who === 'doug'; for (const rider of among(PEOPLE, who)) for (const craft of among(PEOPLED[place], what)) for (let tries = 3; tries--;) { try { await one(rider, craft, first); first = false; await home(); break; } catch (e) { console.log('once more:', place, craft, rider, e.message.split('\n')[0]); if (!tries) throw e; await home(); } }
  await page.close();
}
await browser.close();
