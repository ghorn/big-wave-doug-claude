// The cards of the Board page for each surfer: src/play/pics/gear-<what>-<rider>.webp and start-<how>-<rider>.webp, taken in the running game, so that he has his own clothes, board and wing. The larger gear-... for tablets go to pics/large.
//   node tools/serve.mjs 8931 &   node tools/rider-pictures.mjs [rider,rider | all] [picture,picture | all] [http://127.0.0.1:8931]     about a minute for each
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; import { RACKED } from '../src/play/rack.js';
const root = new URL('../', import.meta.url), SMALL = [352, 256], LARGE = [634, 460], W = 704, H = 512;
// what is chosen, when the game is held, and where the eye stands: metres from him towards the shore, up, and along the wave the way he goes; then the lens in degrees, and how far over him it looks
// He stands high in the picture, for the name of the card lies over its lower third.
const RIDES = [
  { kind: 'surf', start: 'tow', place: 'steamer', shots: { 'start-tow': ['mode === "tow" && age > 1', [6, 1.5, 5, 29, -0.65]], 'gear-surf': ['mode === "stand" && age > 3.2', [5.6, 2.6, 4.4, 28, -0.65]] } },
  { kind: 'surffoil', start: 'tow', place: 'steamer', shots: { 'gear-surffoil': ['mode === "stand" && age > 2.5', [6, 1.4, 3.5, 27, -0.6]] } },
  { kind: 'wing', start: 'stand', place: 'open', shots: { 'gear-wing': ['mode === "stand" && age > 1.5', [-8, 1.8, -2, 34, 0.35]], 'start-stand': ['true', [-8, 2, 5, 34, 0.35]] } },
  { kind: 'surf', start: 'prone', place: 'steamer', shots: { 'start-prone': ['mode === "prone" && age > 0.1', [4.5, 2.4, 3.5, 28, -0.5]] } },
  { kind: 'wing', start: 'kneel', place: 'open', shots: { 'start-kneel': ['mode === "kneel" && age > 0.4', [-6, 1.7, -5.2, 33, 0.3]] } },
  { kind: 'wing', start: 'wave', place: 'steamer', shots: { 'start-wave': ['mode === "stand" && age > 1.5', [-7, 1.5, -7, 32, 0.3]] } },
];
const [, , who = 'all', what = 'all', base = 'http://127.0.0.1:8931'] = process.argv, riders = who === 'all' ? RACKED.filter(r => r !== 'doug') /* his have no name at the end, gear-wing.webp, and are only taken when he is asked for: his gear-surf and start-tow come from cards.mjs */ : who.split(','), asked = what === 'all' ? null : what.split(',');
const { chromium } = createRequire('/')('playwright'), jobs = riders.flatMap(r => RIDES.filter(s => !asked || Object.keys(s.shots).some(n => asked.includes(n))).map(s => [r, s]));
async function take(rider, s) {
  const name = Object.keys(s.shots)[0], b = await chromium.launch(); try {
    const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(), ev = x => p.evaluate(x); p.on('pageerror', e => console.error(rider, name, e.message));
    await p.addInitScript(() => { if (!localStorage.getItem('wave-lab:play')) localStorage.setItem('wave-lab:play', JSON.stringify({ assist: 'ride', stick: 2 })); });
    await p.goto(`${base}/play.html?quality=medium&dpr=1&rider=${rider}&kind=${s.kind}&start=${s.start}&place=${s.place}`); await p.waitForFunction('window.play && play.loaded', null, { timeout: 120000 }); await p.waitForTimeout(1200);
    // next: [when to hold the game, where the eye stands]
    await ev(`(() => { const c = play.camera, u = c.update.bind(c), g = play.game; let age = 0; window.next = null; c.update = (dt, t, q, a) => { const r = u(dt, t, q, a); if (!window.held) { if (g.state !== 'ride' || !window.next) return r; age += dt; if (!next[0](g.mode, age)) return r; g.pause(true); window.held = true; } const [x, y, z, fov, up] = next[1], m = q.at || q.pose.rider.com, d = q.dir || 1; return { ...r, eye: [m[0] + x, m[1] + y, m[2] + z * d], target: [m[0], m[1] + up, m[2]], fov }; }; })()`);
    const aim = ([when, eye]) => ev(`window.next = [(mode, age) => ${when}, ${JSON.stringify(eye)}]; if (window.held) { play.game.pause(false); window.held = false; }`); await aim(Object.values(s.shots)[0]);
    await ev('document.getElementById("go").click()'); await p.waitForFunction('["ride", "ready"].includes(play.game.state) && !document.body.classList.contains("rehearsing")', null, { timeout: 120000 }); await p.waitForTimeout(300); await ev('play.game.state === "ready" && document.getElementById("begin").click()');
    for (const [i, name] of Object.keys(s.shots).entries()) {
    if (i) await aim(s.shots[name]); await p.waitForFunction('window.held', null, { timeout: 90000, polling: 30 }); if (await ev('play.cast.on') !== rider) throw new Error('somebody else rides');
    await ev('play.engine.gl.canvas.classList.add("themain")'); await p.addStyleTag({ content: 'body *{visibility:hidden!important}.themain{visibility:visible!important}' }); const n = await ev('play.frames'); await p.waitForFunction(`play.frames > ${n} + 3`, null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(400);
    const shot = (await p.screenshot()).toString('base64');
    for (const [dir, [w, h]] of [['', SMALL], ...name.startsWith('gear-') ? [['large/', LARGE]] : []]) { const url = await p.evaluate(async ({ shot, w, h, most }) => { const i = new Image(); i.src = 'data:image/png;base64,' + shot; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; const k = Math.max(w / i.width, h / i.height); x.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k); let u, q = 0.8; do { u = c.toDataURL('image/webp', q); q -= 0.04; } while (u.length * 0.75 > most && q > 0.3); return u; }, { shot, w, h, most: rider !== 'doug' ? Infinity : dir ? 26000 : 8400 /* bytes: everybody loads his, and tests/play/menu.test.mjs weighs them all */ }); const data = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(new URL(`src/play/pics/${dir}${name}${rider === 'doug' ? '' : '-' + rider}.webp`, root), data); console.log(dir + name, rider, data.length); }
    }
  } finally { await b.close(); }
}
const bad = []; await Promise.all([0, 1].map(async () => { for (let j; j = jobs.shift();) await take(...j).catch(() => take(...j)).catch(e => { bad.push(j); console.error('MISSING', j[0], Object.keys(j[1].shots).join(), e.message.split('\n')[0]); }); })); if (bad.length) process.exitCode = 1;
