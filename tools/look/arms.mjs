const [,, repo, out, place] = process.argv; process.chdir(repo); const { launch, serve } = await import(repo + '/tests/browser/cdp.mjs'); const fs = await import('fs'); const s = await serve();
const b = await launch({ width: 1000, height: 700, mobile: true, dpr: 1 }), ev = x => b.evaluate(x), shot = async n => { const r = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 }); fs.writeFileSync(`${out}-${n}.jpg`, Buffer.from(r.data, 'base64')); };
try { await b.goto(s.url + `play.html?quality=low&dpr=1&seed=3&place=${place}&craft=surf&rider=doug&law=bite&view=front&start=prone`); await b.until('window.play && play.frames > 2 && play.loaded && play.dressed', 240000);
 await ev(`document.getElementById('go').click()`); await b.until("['ready','ride'].includes(play.game.state)", 200000); await ev("if(play.game.state==='ready')document.getElementById('begin').click()"); await b.until("play.game.state==='ride'", 60000); await ev('play.hold=true');
 console.log(await ev("Object.keys(play).filter(k=>/crowd|cam|life/i.test(k)).join()+' | crowd in play: '+!!play.crowd"));
 const st = await ev(`(()=>{const C=play.crowd,f=()=>play.frame(1/20);f();const g=C.glad;C.glad=(s,l)=>window.F?(s.seed*13)%1<.45&&l<90:g.call(C,s,l,play.game.t,C.keep);f();const S=C.all.filter(s=>s.base==='sit');return S.map(s=>s.seed.toFixed(2)+' '+Math.hypot(s.X-C.keep.p[0],s.Z-C.keep.p[2]).toFixed(0)+' m '+s.kind).join('; ')})()`); console.log(st); await shot('now');
 await ev('window.F=1'); for(let i=0;i<8;i++){await ev('for(let i=0;i<3;i++)play.frame(1/20);0'); if(i===2||i===7)await shot('up'+i);}
 console.log(await ev(`play.crowd.all.filter(s=>s.kind==='hoot').length`));
} finally { b.close(); s.close?.(); process.exit(); }
