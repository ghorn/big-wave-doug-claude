// For a change that must not change a ride: the same rides in two trees, every number of the state after every step compared to the last bit, and which properties a ride gets after its first reset. Some 3 minutes, no browser. Rides that are the same need no paddle check.
//   node tools/bitride.mjs <old tree> <new tree>     exit code 1 if any ride differs or none could be ridden
import { resolve } from 'node:path'; const roots=process.argv.slice(2).map(p=>resolve(p)),rnd=s=>()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff,late={};
const go=async root=>{const{createRide,practise,GEAR}=await import(root+'/src/ride/index.js'),S=await import(root+'/src/ride/synthetic.js');const out={};
for(const kind of['surf','surffoil','wing'])for(const gear of (Array.isArray(GEAR[kind])?GEAR[kind].map(g=>g):Object.keys(GEAR[kind]||{})))for(const start of['prone','kneel','stand','tow','swim']){
let h=0,n=0;const b=new Float64Array(1),u=new Uint32Array(b.buffer),put=v=>{b[0]=v;h=Math.imul(h^u[0],16777619)+u[1]|0;n++;};const id=[kind,gear,start].join(' ');try{
const R=rnd(7),r=createRide({kind,gear,ocean:S.slope({angle:.35}),air:S.steady?S.steady(8,0,0):undefined});r.reset({x:0,y:null,z:0,heading:.2,speed:start==='swim'?0:7,start,t:0});const had=new Set(Object.keys(r));const I={};let k=0;
for(let i=0;i<900;i++){if(i%40===0)Object.assign(I,{look:R()*2-1,lean:R()*2-1,sheet:R(),paddle:R()>.5?1:0,stand:R()>.6,asks:R()>.5?'edge':'turn',jump:R()>.9,x:R()*2-1,y:R()*2-1});r.step(i/60,1/60,I);if(i===600)r.fall?.('rail');for(const v of[r.X,r.V,r.Q,r.W,r.Xr,r.Vr,r.u])for(const q of v)put(q);for(const q of Object.values(r.info))if(typeof q==='number')put(q);
for(const p in r)if(!had.has(p)){had.add(p);(late[root.split('/').pop()]||={})[p]??=id+' '+i;}}
r.reset({x:3,z:1,heading:-.3,speed:6,start,t:20});for(let i=0;i<120;i++){r.step(20+i/60,1/60,I);for(const q of r.X)put(q);}out[id]=h+' '+n+' '+r.mode;}catch(e){out[id]='threw '+e.message;}}return out;};
const[a,b]=[await go(roots[0]),await go(roots[1])];let same=0,thrown=0;for(const k in a){if(a[k]===b[k])same++;else console.log('DIFFERENT',k,a[k],b[k]);if(/^threw/.test(a[k])){thrown++;if(thrown<4)console.log(k,a[k]);}}console.log(same,'of',Object.keys(a).length,'the same to the last bit;',thrown,'threw');console.log('come after the first reset:',late);
process.exit(same===Object.keys(a).length&&!thrown?0:1);
