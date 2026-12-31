// The replay cameras and the shared picture with the real renderer. node tests/play/extras.browser.mjs [folder for pictures]
// The rider is a mark on the open face well ahead of the landing lip, not a ride: closer in he is behind the falling water, where nobody sees him from above. The share sheet is a stand-in: headless Chromium has none.
import { mkdirSync, writeFileSync } from 'fs'; import { launch, serve } from '../browser/cdp.mjs';
const out = process.argv[2]; if (out) mkdirSync(out, { recursive: true }); const s = await serve(), b = await launch({ width: 390, height: 844, mobile: true, dpr: 1 }); let good = 0, bad = 0; const say = (ok, n, more = '') => { ok ? good++ : bad++; if (!ok) console.log('FAIL', n, more); };
try {
  for (const [key, i] of [['pipeline', 3], ['mavericks', 3], ['teahupoo', 3], ['nazare', 3]]) {
    await b.goto('about:blank'); await b.goto(`${s.url}?paused=1&hold=1&map=0&break=${key}`); await b.until('window.wave && window.wave.hold');
    for (const [name, size] of [['channel', [390, 844]], ['drone', [390, 844]], ['channel', [844, 390]], ['drone', [844, 390]]]) {
      await b.size(...size); const r = await b.evaluate(`(async()=>{
        const {createReplay,waveOf}=await import('./src/play/replay.js'),{createShare}=await import('./src/play/share.js'),E=wave.engine,f=E.field,w=f.wave(${i}),t0=w.T+w.td*w.tu,R=createReplay(12);
        for(let t=t0;t<t0+5;t+=1/30){const z=f.peelZ(w,t,w.td)+w.dir*2.4*w.L,x=f.crestX(w,z,t)+.25*w.L,y=f.layers(x,z,t).at(-1).y;R.push(t,{board:{p:[x,y,z],q:[0,0,0,1]},rider:{com:[x,y+1,z],feet:[[x,y,z],[x,y,z]]},wing:null,mode:'stand'})}
        const t=t0+2.5,p=R.frame(t),c=R.camera('${name}',p,waveOf(f,t,p),${size[0]}/${size[1]}),g=document.getElementById('gl');E.resize(${size[0]},${size[1]},1);E.focusZ=p.rider.com[2];E.debug.points([{at:p.rider.com,color:'#ff2a2a',size:9}]);
        const draw=()=>E.render(t,c);let sent=null;const win={navigator:{share:async d=>{sent=d},canShare:()=>true},document,File,URL,setTimeout:setTimeout.bind(window)},S=createShare({win});const ok=await S.picture(g,draw),how=await S.send('hi');const file=sent&&sent.files&&sent.files[0];if(!file)return{ok,how};
        const m=await createImageBitmap(file),k=new OffscreenCanvas(m.width,m.height),x=k.getContext('2d');x.drawImage(m,0,0);const d=x.getImageData(0,0,m.width,m.height).data;let red=0,rx=0,ry=0,lo=255,hi=0;for(let q=0;q<d.length;q+=4){if(d[q]>150&&d[q+1]<90&&d[q+2]<90){red++;rx+=q/4%m.width;ry+=Math.floor(q/4/m.width)}lo=Math.min(lo,d[q+1]);hi=Math.max(hi,d[q+1])}
        const data=await new Promise(o=>{const r=new FileReader();r.onload=()=>o(r.result.split(',')[1]);r.readAsDataURL(file)});return{ok,how,type:file.type,bytes:file.size,w:m.width,h:m.height,red,rx:rx/red/m.width,ry:ry/red/m.height,range:hi-lo,data,fov:c.fov};})()`);
      const n = `${key}-${name}-${size[0] > size[1] ? 'wide' : 'tall'}`; say(r.ok && r.how === 'shared' && r.type === 'image/jpeg', n + ' picture', JSON.stringify(r).slice(0, 200)); say(r.range > 100, n + ' is not blank', r.range); say(r.red > 3 && Math.abs(r.rx - 0.5) < 0.2 && Math.abs(r.ry - 0.5) < 0.2, n + ' shows him near the middle', [r.red, r.rx, r.ry]);
      console.log(n.padEnd(24), `${r.w}x${r.h}`, `${Math.round(r.bytes / 1000)} kB`, 'fov', r.fov?.toFixed(1), 'mark', r.red, r.rx?.toFixed(2), r.ry?.toFixed(2)); if (out && r.data) writeFileSync(`${out}/${n}.jpg`, Buffer.from(r.data, 'base64'));
    }
  }
  say(!b.errors.length, 'no page errors', b.errors.join('\n'));
} catch (e) { bad++; console.error(e.message); } finally { await b.close(); s.stop(); }
console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
