// real rides, the figure posed each step in the tree given; thumb left, right, left
const T=process.argv[2];const imp=p=>import(T+'/'+p);
const {figureFor}=await imp('tests/figure.mjs'),{field}=await imp('tests/helpers.mjs'),{airOf}=await imp('tests/play/helpers.mjs'),{Game}=await imp('src/play/game.js'),B=await imp('src/play/body.js');
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),L=a=>Math.hypot(...a);
const TIED=!!process.env.TIED;const WHO=(process.argv[3]||'doug,ryan,ella,fabriel,laird,thomas').split(',');
const RIDES=process.argv[4]?JSON.parse(process.argv[4]):[['surf','rincon','gun'],['surf','sunset','gun'],['surf','rincon','longboard']];
for(const [kind,place,gear] of RIDES)for(const stance of [1,-1])for(const first of [.8,-.8]){
 const men=[];for(const w of WHO){const f=await figureFor(w);f.stance=stance;men.push([w,f,{knee:9,wet:0,ank:0,fast:[0],n:0,hip:9}])}
 const f=field(place),g=new Game({field:f,air:airOf(f)});g.set({kind,start:'tow',stance,gear});g.ready();g.start();let n=0,i=0;
 for(;i<1500&&g.state!=='over';i++){const s=g.pose?.mode==='stand'?++n:n;const roll=s<60?0:(Math.floor((s-60)/100)%2?-first:first);
  g.advance(1/60,{update:()=>({roll,fore:0,crouch:.4,twist:0,hip:0,sheet:.6,wingYaw:0,wingTilt:0,action:0,look:null,line:null,assist:{G:1,B:1,H:1,S:.6}})},0);
  const P=g.pose,R=P.rider;if(P.mode!=='stand'||!R)continue;const D=P.board.deck||P.board.p,q=P.board.q,loc=p=>B.qrot(B.qconj(q),sub(p,D));
  for(const [w,m,o] of men){const s=m.place({mode:'stand',q:[...q],hips:[...(R.hips||[R.com[0],R.com[1]-.1,R.com[2]])],feet:R.feet,crouch:R.crouch,twist:R.twist,feel:R.feel,flies:kind!=='surf',tied:TIED,effort:.4,t:i/60}),S=stance>0?'R':'L',j=s.joints[S],k=loc(j.knee),h=loc(s.hips);
   const a=Math.acos(Math.max(-1,Math.min(1,dot(sub(j.knee,j.ankle),B.qrot(s.q[B.BI['foot'+S]],[0,1,0]))/L(sub(j.knee,j.ankle)))))*57.3;
   if(n>30){o.n++;o.knee=Math.min(o.knee,k[1]);o.hip=Math.min(o.hip,h[1]);o.ank=Math.max(o.ank,a);if(k[1]<.05)o.wet++;if(o.was)for(const Q of ['R','L'])for(const x of ['knee','ankle']){const v=L(sub(loc(s.joints[Q][x]),o.was[Q+x]))*60;o.all=o.all||[];o.all.push([n,v,Q===S?'back':'front',x]);if(v>o.fast[0])o.fast=[v,Q===S?'back':'front',x,(n/60).toFixed(2)]}}
   o.was={};for(const Q of ['R','L'])for(const x of ['knee','ankle'])o.was[Q+x]=loc(s.joints[Q][x])}}
 for(const [w,,o] of men){{const late=n-12,q=(o.all||[]).filter(e=>e[0]<late).sort((a,b)=>b[1]-a[1])[0];o.calm=q?q[1].toFixed(1)+' '+q[2]+' '+q[3]+' '+(q[0]/60).toFixed(2):'-';}console.log([kind,place,gear,stance>0?'reg':'goofy',first>0?'R':'L',w,o.n,'knee',o.knee.toFixed(2),'low%',(100*o.wet/o.n||0).toFixed(0),'hip',o.hip.toFixed(2),'ankle',o.ank.toFixed(0),'fast',o.fast[0].toFixed(1),...o.fast.slice(1),'before the end: '+o.calm].join('\t'))}}
