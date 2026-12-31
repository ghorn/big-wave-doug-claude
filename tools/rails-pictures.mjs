// Eight pictures of one change of rail (tools/rails.mjs has the numbers), "Edge as speed and hill allow" off above, on below: node tools/rails-pictures.mjs OUT.webp [law] [seconds before the first thumb]. Same start, same thumb: .8 s to one side, then to the other; the pictures at the change and .4, .8 and 1.3 s after it
import { readFileSync, rmSync, writeFileSync } from 'node:fs'; import { launch, serve } from '../tests/browser/cdp.mjs';
const [out, law = 'bite', first = '1.6'] = process.argv.slice(2); if (!out) { console.error('node tools/rails-pictures.mjs OUT.webp [law] [seconds]'); process.exit(2); }
const s = await serve(), b = await launch({ width: 760, height: 400, mobile: true, dpr: 2 }), ev = b.evaluate, wait = ms => new Promise(r => setTimeout(r, ms)), shots = [], one = `${out}.png`;
try {
  for (const on of [false, true]) {
    await b.goto(`${s.url}play.html?quality=low&dpr=2&place=sunset&kind=surf&start=tow&scope=ride&seed=9100&law=${law}`); await b.until('window.play&&play.loaded&&play.dressed&&!play.later', 300000);
    // The game stands still but for go(n); from letting go on the thumb is the one of this bench
    await ev(`play.hold = true; window.U = 0; window.go = n => { const e = play.engine, d = e.render; e.render = () => {}; for (let i = 0; i < n; i++) play.frame(1 / 60); e.render = d; };
      { const g = play.game, A = g.advance; g.advance = function (dt, inp, ...r) { if (!inp.railed) { inp.railed = true; const u = inp.update; inp.update = function (...q) { const o = u.apply(this, q), I = o || inp.intent;
        if (!g.begun) I.action = g.t >= (g.plan?.release ?? 0) && g.count % 20 < 10 ? 1 : 0; else { U += 1 / 120; const t = U - ${first}, d = g.plan.dir || 1; I.line = t < 0 ? 0 : t < 0.8 ? 0.6 * d : -0.6 * d; I.roll = 0; I.look = null; I.asks = '${law}'; I.waits = ${on}; } return o; }; } return A.call(this, dt, inp, ...r); }; } 1`);
    await wait(1500); await ev("document.getElementById('titlePlay')?.click(); 1"); await wait(1500); await ev("document.getElementById('go').click(); 1"); await wait(800);
    for (let i = 0; i < 80 && !await ev("(go(5), play.game.state === 'ready' || play.game.state === 'ride')"); i++); await ev("play.game.start(); for (let i = 0; i < 2000 && !play.game.begun; i++) go(1); 1"); await ev(`go(${Math.round((+first + 0.8) * 60)}); 1`);
    const help = await ev('play.game.ride.wise'); if (help > 0.001) throw new Error(`help ${help}: this is not Expert`);
    for (const n of [0, 24, 24, 30]) { await ev(`${n} && go(${n}); play.frame(1 / 60); 1`); await wait(1500); await ev('play.frame(1e-6); 1'); const edge = await ev('Math.round(Math.abs(Math.atan2(play.game.ride.sheet[2], play.game.ride.sheet[1])) * 57.3)'), up = await ev("play.game.state === 'ride' && play.game.ride.mode === 'stand'"); shots.push({ src: 'data:image/png;base64,' + (await b.shot(one), readFileSync(one).toString('base64')), text: `hill ${on ? 'ON' : 'OFF'}, ${['the thumb changes sides', '0.4 s later', '0.8 s later', '1.3 s later'][shots.length % 4]}${up ? `, edge ${edge}°` : ', fallen'}` }); }
  }
  await ev(`window.sheet = document.createElement('canvas'); sheet.width = 1900; sheet.height = 552; 1`);
  for (const [i, p] of shots.entries()) await ev(`(async () => { const i = new Image(); i.src = ${JSON.stringify(p.src)}; await i.decode(); const x = sheet.getContext('2d'), X = ${i % 4} * 475, Y = ${i >> 2} * 276; x.imageSmoothingQuality = 'high'; x.fillStyle = '#061a24'; x.fillRect(X, Y, 475, 276); x.drawImage(i, X + 2, Y + 26, 471, 248); x.fillStyle = '#fff'; x.font = '600 15px sans-serif'; x.fillText(${JSON.stringify(p.text)}, X + 8, Y + 18); return 1; })()`);
  writeFileSync(out, Buffer.from((await ev("sheet.toDataURL('image/webp', 0.8)")).split(',')[1], 'base64')); console.log(shots.map(p => p.text).join('\n'));
} finally { await b.close(); s.stop(); rmSync(one, { force: true }); } process.exit(0);
