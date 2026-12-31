import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');const [,,PL,OUT,SHOT]=process.argv;
const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
if(OUT!=='.24')await p.route('**/src/play/show.js*',async r=>{const q=await r.fetch(),t=await q.text();if(!t.includes('out: 0.24'))throw 1;await r.fulfill({response:q,body:t.replace('out: 0.24','out: '+OUT)});});
await p.goto(`http://127.0.0.1:8974/play.html?quality=low&dpr=0.5&place=${PL}&kind=surf`);const t0=Date.now();
await p.waitForFunction(()=>window.play?.show?.best&&!play.show.best.old&&play.show.done&&play.dressed&&!/opening|rehearsing/.test(document.body.className),null,{timeout:200000,polling:200}).catch(()=>console.log(PL,'TIMEOUT'));
const r=await p.evaluate(()=>{const s=play.show.best,f=(t)=>s.tape.frame(t).rider.com;return{gear:play.game.choice.gear,start:play.game.choice.start,wave:s.plan.wave,long:+(s.to-s.from).toFixed(1),whole:+s.long.toFixed(1),rest:+s.rest.toFixed(1),along:+Math.abs(f(s.to)[2]-f(s.from)[2]).toFixed(0),page:document.body.dataset.page}});console.log(PL,OUT,JSON.stringify(r),'ready',((Date.now()-t0)/1000).toFixed(0),errs.join('|'));
if(SHOT)for(let i=0;i<4;i++){await p.screenshot({path:`shots/${PL}_${OUT}_${i}.png`});await p.waitForTimeout(2500);}
await b.close();
