import { colorOf } from '../draw.js';
import { INK } from './scopeview.js';

const ask=colorOf(INK.ask), got=colorOf(INK.got), brake=colorOf(INK.goes);
const stop=colorOf(INK.less), feet=colorOf(INK.more), pale=[1,1,1,.78], faint=[1,1,1,.38];
const add=(p,a,s)=>[p[0]+a[0]*s,p[1]+a[1]*s,p[2]+a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const line=(B,p,q,c,w=.022)=>B.line(...p,...q,c,w);
const signed=(x,d=0)=>{
  const n=+x.toFixed(d);
  return (n>0?'+':n<0?'−':'')+Math.abs(n);
};
function tag(names,track,text,ink,p,to,from) {
  names.push({p,from,track,text,ink,to,beside:true,mark:'frame'});
}

// Positions belong to the same solver step as the two torques. Keep only
// the sampled deck, without consulting the camera, path or animated pose.
function frame(v) {
  const read=k=>v('turn.'+k);
  const f=[read('fx'),read('fy'),read('fz')], r=[read('rx'),read('ry'),read('rz')];
  const q=[read('qx'),read('qy'),read('qz')], c=[read('cx'),read('cy'),read('cz')];
  const o=[read('ox'),read('oy'),read('oz')], d=add(c,q,-1), length=Math.sqrt(dot(d,d));
  if (!(length>.0001 && Number.isFinite(length+dot(o,o)) &&
      Math.abs(dot(f,f)-1)+Math.abs(dot(r,r)-1)+Math.abs(dot(f,r))<.001)) return;
  return {read,f,r,q,c,o,e:scale(d,1/length),up:cross(r,f)};
}

// Signed metres on the three torque bars. Linear through both 60 N m
// stops, then compress only the overflow so a large spring stays in view.
const span=n=>Math.abs(n)<=60 ? .012*n:Math.sign(n)*(.72+.54*(1-60/Math.abs(n)));

export function drawTwist(B,names,v,now) {
  now.at='twist.solve';
  const a=frame(v);
  if (!a) return;
  const {read,f,r,q,c,o,e,up}=a;
  const target=read('target'), angle=read('angle'), board=read('board');
  const spring=read('spring'), drag=read('brake'), raw=read('request');
  const clipped=read('clipped'), load=read('load'), actual=read('applied');
  if (!(load>=0 && load<=1 && Math.abs(clipped)<=60 && Math.abs(actual)<=60 &&
      Number.isFinite(target+angle+board+spring+drag+raw+read('spin')))) return;

  // Q to C follows the leg. The crosspiece stays on the rolling deck.
  const hub=add(c,e,.8);
  line(B,q,c,pale,.032);
  line(B,c,hub,faint);
  line(B,add(q,r,-.48),add(q,r,.48),pale,.028);
  B.dot(...add(q,r,.48),pale,.077);
  B.dot(...q,pale,.058);

  // The reference is a plumb line through a point aft of O. Its arrow
  // always points down. The signed rate is given by the label alone.
  const tail=add(o,f,-.72), vertical=h=>[tail[0],tail[1]+h,tail[2]];
  for(let i=0;i<6;i++)line(B,vertical(1.72-.22*i),vertical(1.6-.22*i),brake);
  B.arrow(...vertical(.4),0,-.4,0,brake,.038);
  tag(names,'twist.solve.down','spin ↓ '+signed(board,1)+' rad/s','goes',vertical(1.72),-1,tail);

  // The deck dial shows stance offsets at true scale. Zero at the
  // nose. A change in the angle must never change the other ray.
  const ray=(t,h)=>add(add(hub,f,h*Math.cos(t)),r,h*Math.sin(t));
  const wish=target, body=angle, tip=ray(body,.9), hollow=ray(wish,1.6);
  line(B,hub,ray(0,1.73),faint);
  for(let j=0;j<5;j++)line(B,ray(wish,.30*j),ray(wish,.30*j+.2),ask,.035);
  // An open diamond, tilted so that it also reads looking down on the board.
  const tangent=add(scale(r,Math.cos(wish)),f,-Math.sin(wish));
  const slant=add(add(up,f,.7*Math.cos(wish)),r,.7*Math.sin(wish));
  const top=add(hollow,slant,.096), bottom=add(hollow,slant,-.096);
  for(const s of [-1,1]){
    const side=add(hollow,tangent,s*.115);
    line(B,top,side,ask,.028);
    line(B,side,bottom,ask,.028);
  }
  // Join the directions at the inner radius for an angular reading even
  // when the two tips have different radii in a near-axial chase view.
  const gap=Math.atan2(Math.sin(wish-body),Math.cos(wish-body));
  if(Math.abs(gap)>.04)for(let j=0;j<6;j++)
    line(B,ray(body+j*gap/6,.9),ray(body+(j+1)*gap/6,.9),pale,.018);
  line(B,hub,tip,got,.042);
  B.dot(...tip,got,.1);
  B.dot(...hub,pale,.056);
  const degrees=x=>signed(x*180/Math.PI,1)+'°';
  tag(names,'twist.solve.aim','aim '+degrees(target),'ask',hollow,1,hub);
  tag(names,'twist.solve.body','twist '+degrees(angle),'got',tip,-1,hub);

  // Spring, relative-rate brake, then the combined effort. The short
  // orange caps belong to the sum before the previous load is applied.
  const high=add(c,e,.33), low=add(c,e,.08), net=add(c,e,-.19);
  const s=add(high,r,span(spring)), b=add(low,r,span(drag));
  line(B,high,s,ask,.032);
  line(B,low,b,brake,.032);
  B.dot(...s,ask,.064);
  line(B,add(b,up,-.065),add(b,up,.065),brake,.034);
  tag(names,'twist.solve.parts','spring '+signed(spring)+'  brake '+signed(drag),'ref',s,1,high);
  const bound=add(net,r,span(clipped)), applied=add(net,r,span(actual));
  line(B,add(net,r,-.72),add(net,r,.72),faint);
  for(const sign of [-1,1]){
    const p=add(net,r,.72*sign);
    line(B,add(p,up,-.075),add(p,up,.075),stop,.03);
  }
  if(raw!==clipped)line(B,bound,add(net,r,span(raw)),stop,.042);
  // A prior hit in this interval is a detached tick below the bar.
  // Report the pre-load demand. Never add it to the current effort.
  const peak=v('turn.peak');
  if (Number.isFinite(peak) && Math.abs(peak)>Math.max(60,Math.abs(raw))) {
    const p=add(add(net,r,span(peak)),up,-.16);
    line(B,add(p,up,-.06),add(p,up,.06),stop,.045);
    tag(names,'twist.solve.peak','peak '+signed(peak)+' N·m','less',p,Math.sign(peak),net);
  }
  line(B,net,bound,ask,.05);
  line(B,net,applied,got,.035);
  B.dot(...applied,got,.09);
  tag(names,'twist.solve.effort',signed(clipped)+' × '+Math.round(100*load)+'% → '+signed(actual)+' N·m',
    'got',applied,-1,net);
}

// Positive about the upward leg turns left on a flat upright board.
// Outer blue is demanded, inner amber delivered. Both share one scale.
export function drawCouple(B,names,v,now) {
  now.at='twist.couple';
  const a=frame(v);
  if (!a) return;
  const {read,f,r,q,c,o,e,up}=a;
  const need=read('applied')+read('other'), limit=read('limit'), gotYaw=read('couple');
  const mx=read('mx'), my=read('my'), mz=read('mz');
  const axis=add(f,e,-dot(f,e)), len=Math.sqrt(dot(axis,axis));
  if (!(len>.001 && limit>=0 && Math.abs(gotYaw)<=limit &&
      Number.isFinite(need+limit+mx+my+mz))) return;
  const start=scale(axis,1/len), turn=cross(e,start), hub=add(q,e,.18);
  const arc=x=>Math.atan(x/45);
  const pt=(r,t)=>add(add(hub,start,r*Math.cos(t)),turn,r*Math.sin(t));
  const demand=arc(need), sent=arc(gotYaw), last=pt(.74,sent), first=pt(.98,demand);
  line(B,q,c,pale);
  B.dot(...q,pale,.06);
  line(B,hub,pt(1.07,0),faint);
  for(const sign of [-1,1]){
    const t=sign*arc(limit);
    line(B,pt(.65,t),pt(1.05,t),stop,.027);
  }
  for(let j=0;j<6;j++)line(B,pt(.98,demand*j/6),pt(.98,demand*(j+.58)/6),ask,.03);
  line(B,pt(.91,demand),pt(1.05,demand),ask,.03);
  for(let j=0;j<10;j++)line(B,pt(.74,sent*j/10),pt(.74,sent*(j+1)/10),got,.04);
  B.dot(...last,got,.09);
  tag(names,'twist.couple.need','need '+signed(need,1)+' N·m','ask',first,1,pt(.98,0));
  // In unstrapped legs() the 0.25 m lever multiplies the unbounded
  // previous compression. This is different from the capped load fraction.
  tag(names,'twist.couple.limit','prev '+Math.round(limit*4)+' N · ±'+(+limit.toFixed(1))+' N·m',
    'less',pt(1.05,arc(limit)),-1,hub);
  tag(names,'twist.couple.leg','free '+signed(gotYaw,1)+' N·m','got',last,-1,pt(.74,0));

  // Whole feet moment, including P × F, about the board COM. Double
  // arrowhead denotes an axial vector. Its label gives the magnitude.
  const m=add(add(scale(f,mx),up,my),r,mz), strength=Math.sqrt(dot(m,m));
  const t=strength>0 ? .88*Math.atan(strength/65)/strength : 0;
  const end=add(o,m,t);
  B.dot(...o,feet,.07);
  if(strength>0){
    B.arrow(...o,...scale(m,.68*t),feet,.032);
    B.arrow(...add(o,m,.54*t),...scale(m,.46*t),feet,.032);
  }
  tag(names,'twist.couple.feet','feet '+(+strength.toFixed(1))+' N·m','more',end,1,o);
}
