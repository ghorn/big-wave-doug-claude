// A fall as the live view shows it, moment by moment: node tools/fall-pictures.mjs OUT.webp [thumb] [law] [which fall]. Rincon, paddled, longboard, the thumb down the wave from the first moment on his feet (or the thumb given, + along the wave). Under each picture: the edge asked for, what the board gives, and how far his body leans, all against square to the water
import { readFileSync, rmSync, writeFileSync } from 'node:fs'; import { launch, serve } from '../tests/browser/cdp.mjs';
const [out, thumb = '-0.4', law = 'bite', nth = '1'] = process.argv.slice(2); if (!out) { console.error('node tools/fall-pictures.mjs OUT.webp [thumb] [law] [which fall]'); process.exit(2); }
const s = await serve(), b = await launch({ width: 760, height: 400, mobile: true, dpr: 2 }), ev = b.evaluate, wait = ms => new Promise(r => setTimeout(r, ms)), shots = [], one = `${out}.png`, BEFORE = [0.75, 0.45, 0.2, 0.05];
try {
  await b.goto(`${s.url}play.html?quality=low&dpr=2&place=rincon&kind=surf&start=prone&gear=longboard&scope=ride&law=${law}`); await b.until('window.play&&play.loaded&&play.dressed&&!play.later', 300000);
  await ev(`play.hold = true; window.U = 0; window.go = n => { const e = play.engine, d = e.render; e.render = () => {}; for (let i = 0; i < n; i++) play.frame(1 / 60); e.render = d; };
    { const g = play.game, A = g.advance; g.advance = function (dt, inp, ...r) { if (!inp.felled) { inp.felled = true; const u = inp.update; inp.update = function (...q) { const o = u.apply(this, q), I = o || inp.intent;
      if (g.ride.mode === 'stand') { U += 1 / 120; I.line = ${thumb} * (g.plan.dir || 1); I.roll = 0; I.look = null; I.asks = '${law}'; I.waits = true; } return o; }; } return A.call(this, dt, inp, ...r); }; } 1`);
  await wait(1500); await ev("document.getElementById('titlePlay')?.click(); 1"); await wait(1500); await ev("document.getElementById('go').click(); 1"); await wait(800);
  for (let i = 0; i < 80 && !await ev("(go(5), play.game.state === 'ready' || play.game.state === 'ride')"); i++);
  // The first wave on which this thumb throws him, once to find it and once more for the pictures
  const begin = again => ev(`${again ? 'play.game.ready(true); ' : ''}play.game.start(); U = 0; for (let i = 0; i < 3000 && play.game.ride.mode !== 'stand'; i++) go(1); 1`); let fell = 0;
  for (let w = 0, found = 0; w < 24 && !fell; w++) { if (w) await ev('play.game.ready(); 1'); await begin(false); const u = await ev("(() => { for (let i = 0; i < 200 && U < 3 && play.game.state === 'ride' && play.game.ride.mode === 'stand'; i++) go(1); return U; })()"); console.log(`wave ${w + 1}: ${u.toFixed(2)} s`); if (u < 2.95 && ++found === +nth) fell = u; }
  if (!fell) throw new Error('no such fall in 24 waves'); await begin(true); const TIMES = BEFORE.map(b => fell - b);
  for (const t of TIMES) {
    await ev(`for (let i = 0; i < 300 && U < ${t} - 1 / 60 && play.game.state === 'ride'; i++) go(1); play.frame(1 / 60); 1`); await wait(1500); await ev('play.frame(1e-6); 1');
    const n = await ev(`(() => { const r = play.game.ride, F = r.frame, D = 180 / Math.PI, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return { u: U, help: r.wise, up: play.game.state === 'ride' && r.mode === 'stand', asked: Math.abs(r.edge * r.set * D), gives: Math.atan2(dot(F.P, F.b), dot(F.P, F.n)) * D * Math.sign(r.edge), body: (r.lat[0] - r.cross) * D * Math.sign(r.edge), gear: r.gear.board.length }; })()`);
    if (n.help > 0.001 && t > 0.7) throw new Error(`help ${n.help}: this is not Expert`);
    shots.push({ src: 'data:image/png;base64,' + (await b.shot(one), readFileSync(one).toString('base64')), text: `${n.u.toFixed(2)} s: asked ${n.asked.toFixed(0)}°, board gives ${n.gives.toFixed(0)}°, body ${n.body.toFixed(0)}°${n.up ? '' : ', fallen'}` });
  }
  await ev(`window.sheet = document.createElement('canvas'); sheet.width = 1520; sheet.height = 856; 1`);
  for (const [i, p] of shots.entries()) await ev(`(async () => { const i = new Image(); i.src = ${JSON.stringify(p.src)}; await i.decode(); const x = sheet.getContext('2d'), X = ${i % 2} * 760, Y = ${i >> 1} * 428; x.imageSmoothingQuality = 'high'; x.fillStyle = '#061a24'; x.fillRect(X, Y, 760, 428); x.drawImage(i, X + 2, Y + 30, 756, 396); x.fillStyle = '#fff'; x.font = '600 18px sans-serif'; x.fillText(${JSON.stringify(p.text)}, X + 8, Y + 21); return 1; })()`);
  writeFileSync(out, Buffer.from((await ev("sheet.toDataURL('image/webp', 0.85)")).split(',')[1], 'base64')); console.log(shots.map(p => p.text).join('\n'));
} finally { await b.close(); s.stop(); rmSync(one, { force: true }); } process.exit(0);
