// A real ride at a big break, at the moment the lip comes down on him: fourteen pictures .15 s apart, each without and with the solid white water (switch skin; at every break here, not only where it is let out).
//   node tools/whitewater/lipride.mjs folder tag place ["hour=late&size=.6"] [view]    writes folder/tag-0-off.webp, tag-0-on.webp, ...
import fs from 'fs';import { serve, launch } from '../../tests/browser/cdp.mjs';
const [dir,tag,place='jaws',extra='hour=late',view='shoulder']=process.argv.slice(2),s=await serve(),b=await launch({width:844,height:390});
try{await b.goto(s.url+`play.html?place=${place}&quality=medium&dpr=1.25&gfx=skin&${extra}`);await b.until('window.play?.loaded&&play.dressed',300000);
const R=await b.evaluate(async ([place,view])=>{const P=play,G=P.game,e=P.engine;P.hold=true;document.querySelectorAll('.loading,#opening').forEach(x=>x.remove());document.body.classList.remove('opening');const R0=e.render;let args;e.render=(...a)=>{args=a};e.whiteAll=true;
 e.whiteOn=true;P.desk.spot(false);P.desk.start();const th=[{on:false,x:0,y:0},{on:false,x:0,y:0}],IN=P.input;IN.thumbs.read=function(){const L=P.lip,l=L?.on?L.behind:12;th[0].on=!!G.begun;th[0].x=G.begun?(l<14?.45:l<30?.2:0)*(G.plan?.dir||1):0;return th};const best=[],W={},log=[],why=[];let off=0;let last=-99;
 for(let i=0;i<14000&&best.length<14;i++){P.camera.name=view;P.frame(1/60);const p=G.pose?.board?.p;if(!p||i<180)continue;G.ocean.surface(p[0],p[1],p[2],P.t,null,W);const r=W.rough||0,l=P.lip?.on?P.lip.behind:99;log.push([i,G.state[0],G.begun?1:0,+l.toFixed(0),+r.toFixed(1)].join(' '));if(G.state!=='ride'){if(!off){off=i;why.push(G.reason+' '+G.length.toFixed(1))}if(best.length<2&&i-off>200||i-off>240){off=0;P.desk.start()}}else off=0;const near=G.state==='ride'||i-off<240; /* the seconds after a fall count too: he still sees the water, and it is then that the lip runs past */if(near&&G.begun&&(l<-4||r>.4)&&i-last>=9){last=i;if(!(e.cards&&e.cards.tex)){R0.apply(e,args);for(let k=0;k<4000&&!(e.cards&&e.cards.tex);k++){await new Promise(r=>setTimeout(r,20));if(k%20===0)R0.apply(e,args)}}
   const shot=on=>{e.whiteOn=on;for(let k=0;k<3;k++)R0.apply(e,args);return [e.canvas.toDataURL('image/webp',.9),e.gl.getError(),e.stats.tris]};best.push({i,t:P.t,r,state:G.state,off:shot(false),on:shot(true)})}}
 return {L:e.field.L,cam:P.camera.name,hour:e.hour,films:!!e.cards?.tex,state:G.state,best,log:log.filter((x,i)=>i%60===0).join(' | '),why:why.join(', '),len:''}},[place,view]);
console.log(tag,'L',R.L,R.cam,R.hour,'films',R.films,R.state,R.why,R.len,'errors',b.errors.slice(0,3).join('|'));
console.log(R.log);
R.best.forEach((r,i)=>{console.log(i,(+r.t).toFixed(2),r.r.toFixed(2),r.state,r.on[1],r.off[2],r.on[2]);for(const k of ['off','on'])fs.writeFileSync(`${dir}/${tag}-${i}-${k}.webp`,Buffer.from(r[k][0].split(',')[1],'base64'))});
}catch(x){console.log('X',x.message,b.errors.slice(0,3).join('|'))}
await b.close?.();s.stop?.();process.exit(0);
