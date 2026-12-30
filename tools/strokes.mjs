// Paddling, hands off: how far the board rolls and swings from side to side in one stroke, and how fast it goes, on flat water and in a regular wave of 15 cm from the side.  node tools/strokes.mjs [root of a checkout] [period of the wave, s]
import{resolve}from'node:path';const root=resolve(process.argv[2]||'.'),{createRide}=await import(root+'/src/ride/index.js'),syn=await import(root+'/src/ride/synthetic.js');const D=180/Math.PI,H=1/60;
const T=+(process.argv[3]||2);
for(const gear of['fish','short','semigun','longboard','gun']){const o=[];for(const chop of[0,1]){const ocean=chop?syn.sine({height:.15,period:T,dir:Math.PI/2}):syn.flat();
const r=createRide({kind:'surf',gear,ocean,air:syn.steady(),stance:1});r.reset({start:'prone',speed:1.5});const P=[];let u=0,n=0,c=null,lo=[9,9],hi=[-9,-9],h0=r.headingNow();
for(let i=0;i<30*60&&r.mode==='prone';i++){r.step(i*H,H,{});if(i<600)continue;u+=r.U;n++;const k=Math.floor(r.stroke);if(c!==null&&k!==c){P.push([hi[0]-lo[0],hi[1]-lo[1]]);lo=[9,9];hi=[-9,-9];}c=k;const a=r.lat[2],y=r.headingNow();lo=[Math.min(lo[0],a),Math.min(lo[1],y)];hi=[Math.max(hi[0],a),Math.max(hi[1],y)];}
const mid=j=>P.slice(1).map(p=>p[j]*D).sort((a,b)=>a-b)[P.length>>1]?.toFixed(1);o.push(`${chop?'chop':'flat'} roll ${mid(0)} yaw ${mid(1)} speed ${(u/n).toFixed(2)} strokes ${P.length} ${r.mode}`);}console.log(gear.padEnd(10),o.join(' | '));}
