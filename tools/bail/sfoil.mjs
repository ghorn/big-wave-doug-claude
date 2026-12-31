import {writeFileSync} from 'fs';const R0='/tmp/claude-0/s/147681430369/scratchpad/d18/';const {field}=await import(R0+'tests/helpers.mjs'),{Game}=await import(R0+'src/play/game.js'),{windFor}=await import(R0+'src/wind.js');
const D=180/Math.PI,H={G:.35,B:.3,H:.2,S:.3},L={G:1,B:1,H:1,S:.6},out=[];const kind=process.env.KIND||'surffoil';
for(const p of (process.env.PLACES||'steamer,rincon,sunset').split(','))for(const at of (process.env.AT||'2,4,6,9').split(',').map(Number))for(const thumb of [0,.4,-.4]){const f=field(p),g=new Game({field:f,air:windFor(f)});g.set({kind,start:'tow'});g.ready();g.start();
 const I={roll:0,fore:0,crouch:.4,twist:0,hip:0,sheet:.6,wingYaw:0,wingTilt:0,action:0,look:null,line:0,assist:{...L}},inp={update:()=>I};let on=null,n=0,V=null,a=[0,0,0];const rows=[];
 while(g.state==='ride'&&n++<9000){const k=g.ride;if(on===null&&g.mode==='stand'&&!k.tow)on=g.t;const u=on===null?-1:g.t-on;I.assist=u>.55?{...H}:{...L};I.line=u>=at?thumb:0;g.tick(inp,0);if(g.state!=="ride"||on===null)continue;
  const v=k.Vr;if(V){const e=1-Math.exp(-k.h*(1)/.25);for(let i=0;i<3;i++)a[i]+=((v[i]-V[i])/(1/120)-a[i])*(1-Math.exp(-(1/120)/.25));}V=[...v];
  if(u>=at-.5&&u<=at+4&&Math.round(u*120)%30===0){const x=k.R[0],z=k.R[6],q=Math.hypot(x,z)||1,l=[-z/q,0,x/q];const e=[0,1,2].map(i=>k.Xr[i]-k.X[i]);const t=w=>Math.atan2(w[0]*l[0]+w[2]*l[2],w[1])*D;
   rows.push({s:+(u-at).toFixed(2),ask:(k.goes??k.bankRef)*D,ref:k.bankRef*D,body:k.lat[0]*D,board:t([k.R[1],k.R[4],k.R[7]]),lie:k.lie*D,feels:Math.atan2(a[0]*l[0]+a[2]*l[2],9.81+a[1])*D,head:Math.atan2(k.R[6],k.R[0])*D,U:k.U,fly:k.flyShare,size:f.size});}
  if(u>at+4)break;}
 out.push({p,at,thumb,rows,end:g.state!=='ride'?g.reason+' '+(g.t-(on??0)-at).toFixed(1):''});}
writeFileSync('/tmp/claude-0/s/147681430369/scratchpad/sfoil-'+kind+'.json',JSON.stringify(out));
for(const o of out){const r=s=>o.rows.find(q=>Math.abs(q.s-s)<.05);console.log(o.p,o.at,'thumb',o.thumb,o.end,[0,1.5,3].map(s=>{const q=r(s);return q?`| ${s}s ask ${q.ask.toFixed(0)} body ${q.body.toFixed(0)} board ${q.board.toFixed(0)} slope ${q.lie.toFixed(0)} feels ${q.feels.toFixed(0)} head ${q.head.toFixed(0)} U ${q.U.toFixed(0)}`:'| -'}).join(' '));}
