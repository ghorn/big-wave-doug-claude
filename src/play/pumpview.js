import { colorOf } from '../draw.js';
import { INK } from './scopeview.js';

const blue=colorOf(INK.ask), gold=colorOf(INK.got), mint=colorOf(INK.more);
const stop=colorOf(INK.less), silver=colorOf(INK.ref), faint=[1,1,1,.37];
const add=(p,a,s)=>[p[0]+a[0]*s,p[1]+a[1]*s,p[2]+a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const line=(b,p,q,c,w=.022)=>b.line(...p,...q,c,w);
const tick=(b,p,a,c,l=.065,w=.025)=>line(b,add(p,a,-l),add(p,a,l),c,w);
const fmt=(x,d=0,sign=false)=>{
  const n=+x.toFixed(d);
  return (n<0?'−':sign&&n>0?'+':'')+Math.abs(n);
};
const pct=x=>fmt(100*x,0,true)+'%';
const cm=x=>fmt(100*x)+' cm';
const force=x=>fmt(x)+' N';
function frame(v) {
  const read=k=>v('leg.'+k);
  const f=[read('fx'),read('fy'),read('fz')], r=[read('rx'),read('ry'),read('rz')];
  const q=[read('qx'),read('qy'),read('qz')], c=[read('cx'),read('cy'),read('cz')];
  const o=[read('ox'),read('oy'),read('oz')], d=add(c,q,-1), length=Math.sqrt(dot(d,d));
  const e=scale(d,1/length),up=cross(r,f);
  if (!(length>.0001 && Math.abs(length-read('length'))<.001 && Number.isFinite(dot(o,o)) &&
      Math.abs(dot(f,f)-1)+Math.abs(dot(r,r)-1)+Math.abs(dot(f,r))<.001)) return;
  // A perpendicular ruler follows the rolling deck without projecting
  // the leg onto world up. Keep the right end on deck right.
  const sideways=add(r,e,-dot(e,r)),l=Math.sqrt(dot(sideways,sideways));
  if(!(l>.01))return;
  const a=scale(sideways,1/l);
  return {read,f,r,q,c,o,e,up,a};
}
function tag(names,track,text,ink,p,to,from) {
  names.push({p,from,track,text,ink,to,beside:true,mark:'frame'});
}

export function drawPumpPad(B,names,v,now) {
  now.at='pump.pad';
  const b=frame(v); if(!b)return;
  const {q,e,a,read}=b;
  const weight=v('stroke.weight'),y=v('stroke.y'),avg=v('stroke.mean');
  const delta=v('stroke.delta'),raw=v('stroke.crouch'),blend=v('stroke.blend'),result=read('crouch');
  if(!Number.isFinite(weight+y+avg+delta+raw+blend+result))return;
  const separate=v('stroke.separate')===1;
  const mid=add(q,e,.93);
  // The two rails read pad fraction. A held channel switch can put the
  // new mean outside [-1,1]. Let the rail extend to it, without clipping.
  const at=(i,x)=>add(add(mid,a,i*.37),e,.48*x);
  for(const i of [-1,1]){
    const low=Math.min(-1,i<0?weight:avg), high=Math.max(1,i<0?weight:avg);
    line(B,at(i,low),at(i,high),faint);
    for(const t of [-1,0,1])tick(B,at(i,t),a,silver,t===0?.085:.045,.016);
  }
  const w=at(-1,weight),u=at(1,y),m=at(1,avg);
  line(B,at(-1,0),w,blue,.041);B.dot(...w,blue,.081);
  tag(names,'pump.pad.weight','weight '+pct(weight),'ask',w,-1);
  tick(B,m,a,mint,.13,.038);
  if(Math.abs(delta)>.02)B.arrow(...m,...scale(e,.48*delta),gold,.039);
  B.dot(...u,gold,.079);
  const name=(separate?'pad ':'auto ')+(v('stroke.on')?'':'lift ');
  tag(names,'pump.pad.input',name+pct(y),'got',u,1);
  tag(names,'pump.pad.mean','mean '+pct(avg)+' · ½ s','more',add(m,a,.13),1);
  const dest=add(mid,e,-.77), end=add(dest,a,.46*delta);
  if(Math.abs(delta)>.005) line(B,dest,end,gold,.028);
  B.dot(...end,gold,.054);
  tag(names,'pump.pad.delta','stroke '+pct(delta),'got',end,-1,dest);
  const fit=Math.max(0,Math.min(1,raw)), limited=fit!==raw;
  const mix=blend<.99999?' · mix '+pct(blend).replace('+',''):'';
  const value=(limited?fmt(100*raw)+'→'+fmt(100*fit)+'% · ':'')+fmt(100*result)+'%';
  const high=add(mid,e,.80);
  line(B,add(high,a,-.32),add(high,a,.32),silver);
  for(const t of [-.32,.32])tick(B,add(high,a,t),e,limited?stop:silver);
  const p=add(high,a,.64*(result-.5));
  B.dot(...p,limited?stop:blue,.075);
  tag(names,'pump.pad.fit','fold '+value+mix,limited?'less':'ask',p,1,high);
}

export function drawPumpLeg(B,names,v,now) {
  now.at='pump.leg';
  const b=frame(v); if(!b)return;
  const {q,c,e,a,read}=b;
  const raw=read('raw'),goal=read('goal'),target=read('target'),rate=read('rate');
  const cap=read('cap'),want=read('wantRate'),speed=read('velocity');
  if(!(cap>0 && Number.isFinite(raw+goal+target+rate+want+speed))) return;
  const limited=Math.abs(want)>cap+1e-5;
  // Lengths in metres along the actual shuffled stance-to-mass axis.
  const at=(side,len)=>add(add(q,a,side),e,len);
  line(B,q,c,gold,.045);B.dot(...q,silver,.072);B.dot(...c,gold,.093);
  line(B,at(-.38,0),at(.38,0),faint);
  const wish=at(-.32,goal),request=at(-.32,raw),set=at(.32,target);
  line(B,at(-.32,0),wish,blue,.028);tick(B,wish,a,blue,.11);
  if(Math.abs(goal-raw)>.0001) {
    line(B,wish,request,stop,.026);tick(B,request,a,silver);
    tag(names,'pump.leg.raw','request '+cm(raw),'ref',request,-1);
  }
  tag(names,'pump.leg.goal','aim '+cm(goal),'ask',wish,-1);
  line(B,at(.32,0),set,limited?stop:mint,.03);
  tick(B,set,a,limited?stop:mint,.11);
  tag(names,'pump.leg.target','target '+cm(target),limited?'less':'more',set,1);
  tag(names,'pump.leg.now','leg '+cm(read('length'))+' · '+fmt(speed,2,true)+' m/s','got',c,1,q);
  // Symmetric request and speed limits, positive to deck right. Map the
  // stopped portion to a bounded continuation and retain its raw value.
  const hub=at(0,Math.max(raw,goal,target,read('length'))+.5);
  const reach=s=>Math.abs(s)<=cap?.49*s/cap:Math.sign(s)*(.49+.24*(1-cap/Math.abs(s)));
  const point=s=>add(hub,a,reach(s));
  line(B,point(-cap),point(cap),silver);tick(B,hub,e,silver);
  for(const s of [-cap,cap])tick(B,point(s),e,stop,.105,.029);
  const tip=point(rate);
  line(B,hub,tip,mint,.049);B.dot(...tip,mint,.077);
  if(limited)line(B,tip,point(want),stop,.033);
  tag(names,'pump.leg.rate',(limited?fmt(want,1,true)+' → ':'')+fmt(rate,1,true)+' m/s',
    limited?'less':'more',limited?point(want):tip,1,hub);
  const peak=v('leg.clip');
  const tell=Number.isFinite(peak)&&Math.abs(peak)>Math.abs(want)+.05;
  tag(names,'pump.leg.limit','±'+fmt(cap,1)+(tell?' · peak '+fmt(peak,1,true):'')+' m/s',
    tell?'less':'ref',point(-cap),-1,hub);
}

export function drawPumpLoad(B,names,v,now) {
  now.at='pump.load';
  const b=frame(v); if(!b)return;
  const {o,q,c,e,a,f,up,r,read}=b;
  const max=read('top'), need=read('demand'), got=read('force'), down=read('up');
  const low=read('back'),high=read('front'),ask=read('ask'),lim=read('limited'),trim=read('trim');
  if(!(max>0&&got>=0&&low<=high&&Number.isFinite(need+got+down+lim+ask+trim)))return;
  // Deck coordinates are metres from board mass, never the centre of
  // the screen. When the leg is unloaded there is no pressure point.
  const deck=add(o,up,read('deck'));
  const pt=(x,y=0)=>add(add(deck,f,x),r,y);
  const wanted=pt(ask),bounded=pt(lim),aft=pt(low),front=pt(high),stopped=Math.abs(ask-lim)>1e-5;
  line(B,q,c,faint);tick(B,q,r,silver,.18);tick(B,pt(trim),r,mint,.13);
  line(B,aft,front,silver,.033);
  for(const p of [aft,front])tick(B,p,r,stop,.12,.03);
  if(stopped)line(B,bounded,wanted,stop,.033);
  B.dot(...wanted,blue,.08);tick(B,bounded,r,blue,.093);
  tag(names,'pump.load.ask','ask '+cm(ask)+(stopped?' → '+cm(lim):''),stopped?'less':'ask',wanted,-1,bounded);
  const n=read('loaded')>0 && Number.isFinite(read('actual')+read('side'));
  if(n){
    const p=pt(read('actual'),read('side'));
    line(B,bounded,p,gold,.035);B.dot(...p,gold,.098);
    // Normal force on the board. Separate from the axial load above.
    B.arrow(...p,...scale(up,-.56*down/max),gold,.033);
    tag(names,'pump.load.deck','deck '+force(down)+' · '+cm(read('actual')),'got',p,1,q);
  }else{
    tag(names,'pump.load.deck',got===0?'unloaded':'no compression','less',q,1);
  }
  // Effort scale runs along the leg. Negative demand would require
  // pulling the board up with unstrapped feet. Show the zero stop.
  const base=add(q,a,.42), at=N=>add(base,e,N<0?-.37*(-N)/(max-N):N<=max?1.03*N/max:1.03+.37*(1-max/N));
  const limit=at(max), out=at(got), raw=at(need);
  const held=Math.abs(got-need)>.01;
  line(B,base,limit,silver);tick(B,base,a,stop,.09);tick(B,limit,a,stop,.09);
  if(held)line(B,raw,out,stop,.033);
  if(got>0)line(B,base,out,gold,.043);
  tick(B,raw,a,blue,.078);B.dot(...out,gold,.073);
  tag(names,'pump.load.force',(held?fmt(need)+' → ':'')+force(got)+' leg',held?'less':'got',out,1,base);
  tag(names,'pump.load.max','max '+force(max),'ref',limit,1,base);
  const ms=v('leg.unload')*1000;
  tag(names,'pump.load.trim','trim '+cm(trim),'more',pt(trim),-1);
  if(ms>0)tag(names,'pump.load.gap','unloaded '+fmt(ms,1)+' ms','less',base,-1);
}
