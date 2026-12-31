// The view from below the surface: the same wave mesh seen from its wet side, a patch of seafloor round the eye, bubbles under the whitewater, and murk behind it all.
// Compiled on the first dive. Not a light simulation: light is dimmed for depth below still water, and shadows of waves and foam are left out.
import { HEX_GLSL, MEAN } from './hex.js'; import { FLOOR_GLSL } from './floor.glsl.js'; import { SURFACE, NOISE, TONE } from './shaders.js'; import { LM } from './layout.js';
const N = 73, STEP = 1.6; // seafloor patch: vertices along a side, metres apart
export function patchMesh() { const v = new Float32Array(N * N * 3), ix: number[] = []; for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i - (N >> 1), b = j - (N >> 1), s = Math.max(Math.abs(a), Math.abs(b)); v[k++] = a * STEP * (1 + (s / 22) ** 2); v[k++] = b * STEP * (1 + (s / 22) ** 2); v[k++] = STEP * (1 + 3 * (s / 22) ** 2); if (i < N - 1 && j < N - 1) { const q = j * N + i; ix.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); } } return { v, index: new Uint16Array(ix), n: ix.length }; }
export const patchAt = (eye: number[]) => [0, 2].map(i => Math.round(eye[i] / STEP) * STEP); // whole steps, so the bottom does not swim as the eye moves
// In foam he sees no surface at all, only a cloud: FULL below is 1 from here on, and the surface need not be drawn
const AIRY: [number, number] = [0.1, 0.5], NIGH: [number, number] = [1.5, 4]; // how full of air the water is, 0 to 1; m, the depth of the eye [both chosen]
export const lost = (wild: number, deep: number) => wild >= AIRY[1] && deep <= NIGH[0];
const step3 = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const full = (wild: number, deep: number) => step3(...AIRY, wild) * (1 - step3(...NIGH, deep)); // FULL below, for the engine: between 0 and 1 the surface is laid thinly over what is behind it
const SEA = `uniform sampler2D uFoam;
uniform vec3 uEye,uSun,uSunCol,uZen,uHor,uDeep,uScat,uAbs;uniform float uExp,uAir;uniform vec4 uSea; // murk, depth of the eye, time, L | how full of air the water is, 0 to 1: bubbles too small and too many to be seen one by one throw all light about, so it is white and one sees a few metres
const vec3 GREEN=vec3(.75,1.,1.2); // what floats in murky water takes blue first
vec3 down(float D){return (mix(uHor,uZen,.45)*.8+uSunCol*.8*uSun.y)*exp(-(uAbs+uSea.x*GREEN)*1.2*6.*(1.-exp(-max(D,0.)/6.)));} // daylight left at a depth; it levels off, or nothing could be seen under a big wave
vec3 sunIn(){return vec3(uSun.xz*.75,sqrt(1.-.5625*(1.-uSun.y*uSun.y))).xzy;}
vec3 loss(){return uAbs*.8+uSea.x*GREEN*.7+uAir*.18;} // per metre along a line of sight
vec3 murk(vec3 d){vec3 S=sunIn();float up=d.y*min(uSea.y,1./loss().g);return (uScat*1.15+uDeep*1.5+uSea.x*vec3(.30,.24,.17)+uAir*vec3(.20,.25,.25))*down(uSea.y-up)*mix(.74+.26*d.y+.9*pow(max(dot(d,S),0.),5.)+.10*exp(-9.*d.y*d.y),.95+.22*d.y+.35*max(dot(d,S),0.),uAir);} // brightest toward the sun, darkest straight down, a faint band at the level of the eye where one looks furthest
float grain(){return (fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/200.;} // hides the steps of eight bits in the dark // water without end in direction d
float shafts(vec3 d){vec3 S=sunIn(),X=normalize(cross(S,vec3(0,0,1))),Y=cross(S,X);float an=atan(dot(d,Y),dot(d,X))*.15915494; // beams spread from the sun's place
 return 1.+2.2*(texture(uFoam,vec2(an*2.,uSea.z*.012)).b*texture(uFoam,vec2(an*3.+.4,-uSea.z*.017)).b-.25)*max(dot(d,S),0.)*smoothstep(.0,.09,1.-dot(d,S))*exp(-.12*uSea.y);} // not in the middle, where all beams would meet in a star
vec3 through(vec3 c,vec3 d,float dist){return mix(murk(d)*shafts(d),c,exp(-loss()*dist));}
// Close under the surface where he is thrown about the water is full of air: a cloud, told by the direction alone. The surface itself is lost in it: its folds were flat panes with ruled edges. FULL: how much of the view it takes, 0 deeper down and in clear water
#define FULL (smoothstep(${f1(AIRY[0])},${f1(AIRY[1])},uAir)*(1.-smoothstep(${f1(NIGH[0])},${f1(NIGH[1])},uSea.y)))
vec3 cloud(vec3 d){float t=uSea.z,over=smoothstep(-.04,.2,d.y);vec3 q=uEye+d*2.6,e=d*d*d*d;e/=e.x+e.y+e.z;vec2 g=vec2(.013*t,.4);vec4 W=e.x*texture(uFoam,q.zy*.19+g)+e.y*texture(uFoam,q.xz*.19+g.yx)+e.z*texture(uFoam,q.xy*.19+.7-g);
 return through(mix(murk(d),mix(murk(d)*1.25,down(0.)*vec3(.66,.77,.78)*(.60+.30*W.r),.22+.78*smoothstep(.22,.74,W.a*.75+W.b*.25)),.35+.45*over),d,mix(1.8,2.6,over));}`;
export const MURK_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform mat4 uInv;
${SEA}${TONE}
void main(){vec4 a=uInv*vec4(vP,1,1);vec3 d=normalize(a.xyz/a.w);vec3 c=murk(d)*shafts(d);float full=FULL;if(full>0.)c=mix(c,cloud(d),full);o=vec4(tone(c)+grain(),1);}`;
// Where a tube has closed its roof lies on its floor, in the middle of the water: no air is left, so there is nothing to see. Drawn, the two hid whoever is held down behind flat grey panes. They are the columns from the tip of the lip to where it struck the water in front, and that place is the same all along a wave: here for each break, counted over whole waves. Beyond it the same sheet is the top of the water, so where it has not been counted it is a little less. From 1.8 time units after landing less than a hand of air is left; until then what is in there is real.
export const SHUT = { teahupoo: 147, pipeline: 144, mavericks: 147.5, nazare: 146, jaws: 147.5, waimea: 144, sunset: 144, wedge: 146 }, shutOf = (key: string) => SHUT[key as keyof typeof SHUT] || 142;
export const CEIL_FS = `#version 300 es
precision highp float;precision highp int;in vec3 vPos;in vec3 vN;in vec3 vT;in vec4 vUV;in vec4 vS;in vec4 vK;in vec4 vF;in vec4 vQ;out vec4 o;uniform highp sampler2D uEnv;uniform sampler2D uDet;uniform float uShut;
${SEA}${TONE}${HEX_GLSL}
const vec4 HALF=${MEAN.half};
vec3 env(vec3 d,float lod){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod).rgb;}
float speck(){uvec2 q=uvec2(gl_FragCoord.xy);uint h=(q.x*1597334677u)^(q.y*3812015801u)^(floatBitsToUint(uSea.z)*2654435769u);h^=h>>15;h*=2246822519u;h^=h>>13;h*=3266489917u;h^=h>>16;return float(h>>8)/16777216.;} // 0 to 1, without order and other in each picture: what thins out by it fades evenly to the eye. An ordered pattern was a net of dots standing on the screen
void main(){vec3 V=uEye-vPos;float dist=length(V);V/=dist;float full=FULL;vec2 uv=vUV.xy;float lk=1./sqrt(uSea.w/10.),t=uSea.z;
 vec2 s=(hex(uDet,uv*.0235*lk+vec2(.0065,.0035)*t*lk,HALF).xy-.5)*.9+(hex(uDet,uv.yx*.0855*lk-vec2(.0105,.0075)*t,HALF).xy-.5)*.7;s*=.42*exp(-dist/60.);
 bool roof=vS.x>80.&&vS.x<uShut;if(roof&&smoothstep(1.65,2.05,vS.y)>.004+.99*speck())discard; // a closed tube, see SHUT. It takes the colour of the water first and thins out point by point after that: with whole holes in it, it was pale paper with sharp edges
 vec3 Nn=normalize(vN),n=normalize(Nn-s.x*vT-s.y*normalize(vec3(0,0,1)-Nn*Nn.z));if(dot(Nn,V)<0.)n=-n;float ci=max(dot(n,V),.03);n=normalize(n+V*(ci-dot(n,V)));
 float k=1.-1.7769*(1.-ci*ci);vec3 c=murk(reflect(-V,n)); // past the edge of the window the surface is a mirror
 if(k>0.){float ct=sqrt(k);vec3 T=normalize(-1.333*V+(1.333*ci-ct)*n);float F=.02+.98*pow(1.-ct,5.);vec3 q=T.y>0.?env(T,1.)+uSunCol*7.*smoothstep(.996,.9995,dot(T,uSun)):vec3(0);c=mix(mix(murk(-V)*1.6,q,smoothstep(-.12,.1,T.y)),c,F);}
 float air=smoothstep(0.,.1,uAir),low=smoothstep(1.5,4.,uSea.y),over=air*(1.-.75*low)*smoothstep(-.04,mix(.2,.9,low),-V.y),f=clamp(max(max(vK.w*1.25,vF.x*.75),.9*air*(1.-low)),0.,1.); // air: he is thrown about in it, so all of it round the eye is full of bubbles; low: further down the surface is far off and stays what it is, or a white half stood over a dark one
 float rag=.55;if(f>.01){vec4 a=texture(uFoam,uv*.045*lk+.02*s),b=texture(uFoam,uv.yx*.15*lk+.4);float h=a.r*.55+a.a*.5+b.r*.35,m=smoothstep(1.05-f,1.45-f,h+.1);float near=mix(exp(-dist*.09),.8*over,air*(1.-low))*smoothstep(.35,.85,f); /* in such water the cloud is told by the direction too and not by how far the sheet is: a fold close by before one further off stood there as a flat pane with a straight edge */ vec4 P=texture(uFoam,vPos.zy*.16+vec2(.01*t,0.)),Q=texture(uFoam,vec2(vPos.x+.6*vPos.y,vPos.z-.3*vPos.y)*.31+vec2(.4,.013*t));float puffs=mix(1.,.62+1.05*(P.a*.6+Q.a*.4-.28),exp(-dist*.07)); // near by, thick foam is a ceiling of white bellies, not a sheet
  c=mix(c,down(0.)*vec3(.62,.74,.76)*(.30+.65*b.a*a.b+.35*a.a)*puffs,m*.96);if(near>.01){vec3 q=uEye-V*2.6,e=V*V*V*V;e/=e.x+e.y+e.z;vec2 g=vec2(.013*t,.4);vec4 W=e.x*texture(uFoam,q.zy*.19+g)+e.y*texture(uFoam,q.xz*.19+g.yx)+e.z*texture(uFoam,q.xy*.19+.7-g);rag=W.a;float cl=W.a*.75+W.b*.25+.35*(P.a-.45),lit=smoothstep(.22,.74,cl);
   vec3 w=down(0.)*vec3(.66,.77,.78);c=mix(c,mix(murk(-V)*1.25,w*(.60+.30*W.r),.22+.78*lit),near);dist=mix(mix(dist,1.8,near),2.6,over);}} // thick foam close to the eye is a cloud of bubbles: what one sees is told by the direction, not by the sheet it lies on, so sheets one before the other join. With a colour to each they were flat panes with sharp edges, streaked along the lip
 c=mix(c,murk(-V),exp(-dist*.06)*(1.-smoothstep(.20,.68,max((gl_FrontFacing?-1.:1.)*dot(Nn,V),0.)+.25*(rag-.55)))); // a fold close by that turns away from the eye: the bubbles under it thin out toward its rim, in shreds, and the dark water behind comes through. It ended there in a ruled line against the black
 vec3 seen=through(c,-V,dist);if(roof&&vS.y>1.2)seen=mix(seen,murk(-V)*shafts(-V),smoothstep(1.2,1.7,vS.y));if(full>0.)seen=mix(seen,cloud(-V),full);o=vec4(tone(seen),1.-full);} // in foam the sheets are not to be seen at all: they cut him and the bubbles in two. They go thin as one, blended (engine.js). Thinned out point by point, his board behind them was a heap of loose dots in every still picture
`;
export const BED_VS = `#version 300 es
precision highp float;precision highp int;
${FLOOR_GLSL}
in vec3 aG;uniform mat4 uVP;uniform vec2 uPatch;out vec3 vPos;out vec3 vN;out vec4 vG; // aG: x z spacing, from uPatch
void main(){vec2 p=uPatch+aG.xy;float e=aG.z,l=log2(e);vec4 g=floorRead(p,l);vN=vec3(g.x-floorRead(p+vec2(e,0),l).x,e,g.x-floorRead(p+vec2(0,e),l).x);vG=g;vPos=vec3(p.x,g.x,p.y);gl_Position=uVP*vec4(vPos,1);}`;
// Near by the bottom has a grain of its own, below what the map and its tile hold: knobs and holes in the rock, ripples in the sand. Light only: nothing can touch it. It is read from the foam tile, whose cells make good coral heads, and fades out before it is finer than a pixel.
export const BED_FS = `#version 300 es
precision highp float;precision highp int;in vec3 vPos;in vec3 vN;in vec4 vG;out vec4 o;uniform sampler2D uDet;
${FLOOR_GLSL}${SEA}${TONE}${HEX_GLSL}
const vec4 HALF=${MEAN.half},FOAM=${MEAN.foam};
float knobs(vec2 p,out float fine){vec4 a=hex(uFoam,p*.085,FOAM),b=hex(uFoam,p.yx*.31+.3,FOAM);fine=b.a;return a.a*.62+b.a*.30+a.r*.10;}
void main(){vec3 V=uEye-vPos;float dist=length(V);V/=dist;if(dist>5.&&FULL>.999){o=vec4(tone(cloud(-V))+grain(),1);return;}vec2 m=floorMap(vPos.xz);float lod=log2(max(length(dFdx(vPos.xz)),length(dFdy(vPos.xz)))+1e-4),t=uSea.z,D=max(-vPos.y,0.);floorFine=textureLod(uFloorT,(m+.5)/128.,max(lod,0.)).rg;
 vec3 n=normalize(vN),c=floorAlbedo(vG,vPos.xz,lod);float sand=smoothstep(.35,.75,vG.z),near=1.-smoothstep(12.,34.,dist),shade=1.;
 if(near>0.){vec2 g;float f=0.;if(sand<1.){float h=knobs(vPos.xz,f);vec2 px=dFdx(vPos.xz),py=dFdy(vPos.xz);float k=1./(px.x*py.y-px.y*py.x+1e-9),hx=dFdx(h),hy=dFdy(h);g=clamp(vec2(hx*py.y-hy*px.y,hy*px.x-hx*py.x)*k*.42,-1.6,1.6);float w=near*(1.-sand);n=normalize(n-vec3(g.x,0.,g.y)*w);shade=mix(1.,smoothstep(.22,.72,h),.72*w);c*=mix(vec3(1.),mix(vec3(.62,.66,.60),vec3(1.65,1.45,1.18),smoothstep(.42,.86,h+.25*(f-.5))),w);} // hollows dark, heads pale
  if(sand>0.){float q=dot(vPos.xz,vec2(6.1,1.7))+5.*(floorFine.x+floorFine.y)+1.3*sin(vPos.z*.9),r=sin(q)*.5+.5;n=normalize(n-vec3(1.,0.,.28)*cos(q)*.30*near*sand);c*=1.+(.32*r-.16)*near*sand;}}
 vec2 q=vPos.xz+sunIn().xz/max(sunIn().y,.3)*D;float w1=hex(uDet,q*.055+vec2(.0155,.0085)*t,HALF).b,w2=hex(uDet,q.yx*.0685-vec2(.0115,.0185)*t,HALF).b,w=abs(w1-w2),net=1.+(1.9*exp(-26.*w)-.42)*exp(-.11*D)*max(n.y,0.)*(1.-smoothstep(20.,60.,dist)); // light gathered by the ripples above into a net of bright lines
 vec3 seen=through(c*down(D)*(.22+.78*max(dot(n,sunIn()),0.)*1.15)*shade*net,-V,dist);float full=FULL*smoothstep(1.,5.,dist);if(full>0.)seen=mix(seen,cloud(-V),full);o=vec4(tone(seen)+grain(),1);}`;
// Air driven down where the lip lands and carried along under the roller. Stateless, like the spray: every puff leaves at its own moment of the break clock.
// Seen from below it is not a heap of balls but one white cloud that boils: every puff is a window on the same pattern in the water, so where they overlap they join, and their edges are eaten by it.
export const BUBBLE_COUNT = 1200;
export const BUBBLE_VS = `#version 300 es
${SURFACE}
${NOISE}
in vec2 aQ;uniform mat4 uVP;uniform vec3 uRight,uUp,uEye;uniform vec4 uP;out float vNear;out vec2 vQ;out vec4 vC;out vec4 vM; // z0 z1 depth of the bottom, -
void main(){vec4 w=uW[1],v=uV[1];float id=float(gl_InstanceID)*1.37+v.w*7.1,L=w.y,h=h11(id),g=h11(id+2.3),r=h11(id+5.1),q=h11(id+8.9),z=mix(uP.x,uP.y,(float(gl_InstanceID)+h)/${f1(1200)});gl_Position=vec4(2,2,2,1);vQ=vec2(0);vC=vM=vec4(0);vNear=0.;
 J j=clockLite(1,z);float te=v.z+7.*g*g,age=j.tau-te,life=1.7+2.6*r;if(age<0.||age>life||j.open>.5)return;float a=age/life;
 float row=rowOf(te,v.z);vec4 s=atlas0(${LM.cave}+16,row,j.m);float xm=blendXY(META,row,j.m).x,run=(.42*age-.05*age*age)*L;
 float dig=.35+1.05*vn2(vec2(z*2.1/L+v.y*3.,te*.7)); // the lip goes in deep in one place and hardly at all in the next: fingers, not a hem
 vec3 p=vec3(j.xr+behind(j,te)+L*(xm+s.x-.1*q)+run,0.,z+(q-.5)*.3*L);p.y=max(-L*(.03+(.08+.34*r)*dig*sin(3.1416*min(1.,pow(a,.55)))),-uP.z+.3);
 float R=L*(.055+.085*q*q)*(.55+1.0*a);vNear=ss(.7*R,3.5*R,length(p-uEye));vQ=aQ;vC=vec4(p.y,a,h,r);vM=vec4(run,L,R,te);p+=(uRight*aQ.x+uUp*aQ.y)*R;gl_Position=uVP*vec4(p,1);}`;
export const BUBBLE_FS = `#version 300 es
precision highp float;in float vNear;in vec2 vQ;in vec4 vC;in vec4 vM;out vec4 o;uniform vec2 uView;uniform mat4 uInv;uniform vec4 uP;
${SEA}${TONE}
void main(){float r=dot(vQ,vQ),uBed=uP.z;if(r>1.)discard;vec4 e=uInv*vec4(gl_FragCoord.xy/uView*2.-1.,1,1);vec3 d=normalize(e.xyz/e.w);float dist=1./gl_FragCoord.w;vec3 P=uEye+d*dist;P.x-=vM.x*.8; // the pattern runs along with the water
 float k=2.6/vM.y,t=uSea.z;vec4 n=texture(uFoam,P.zy*k+vec2(0.,-.02*t)),m=texture(uFoam,vec2(P.x+.6*P.y,P.z-.3*P.y)*k*2.9+vec2(.03*t,.4)),f=texture(uFoam,vQ*.23+vC.zw*7.);
 float body=(1.-r)*(1.-r),h=n.a*.60+m.a*.40,a=clamp((h-.70+.42*body-.22*vC.y)*2.6,0.,1.)*smoothstep(0.,.35,body)*smoothstep(0.,.10,vC.y)*(1.-vC.y)*vNear*smoothstep(0.,.8,P.y+uBed);if(a<.004)discard;
 float lit=clamp(.40+.22*vQ.y+2.2*(h-.62)+.25*(f.g-.5),.05,1.25)*exp(min(vC.x,0.)*.9/vM.y*2.); // the heads catch the light from above, the bellies and hollows hang in their own shade
 vec3 c=down(max(uSea.y+uEye.y-P.y,0.))*mix(vec3(.16,.30,.33),vec3(.80,.92,.92),lit);o=vec4(tone(through(c,d,dist)),1.)*a*.85;}`;
function f1(x: number) { return x.toFixed(1); }
