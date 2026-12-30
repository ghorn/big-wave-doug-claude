import { STAND_GLSL } from './stand.js'; import { KELP_GLSL, DAMP } from './kelp.js'; import { FAR_SIDE } from './breaks.js'; import { ARM_GLSL } from './arm.js'; import { FALL, BESIDE, WHOLE, GAP, REST, NEAR, stands, BEND, SHORE, EARLY, PASS, TRAIL } from './field.js'; import { COLS, META, ROWS, ROW_V, ROW_T, LM, C0, T_PRE, T_POST, POST_K, SETTLE, WRAP } from './layout.js'; import { CAP, RIPPLES, TILE } from './rough.js'; import { FLOOR_GLSL } from './floor.glsl.js'; import { SLAB_GLSL, SLAB_VS, SLAB_FACE, SLAB_LIP } from './slab.js'; import { FRINGE_VS, FRINGE_FS } from './fringe.js'; import { CURTAIN_LIP } from './curtain.js'; import { HEX_GLSL, SWITCH_GLSL, MEAN } from './hex.js'; import { WIND_GLSL } from './caps.js'; import { AIR, HAZE } from './haze.js'; import { RELIEF_VS, RELIEF_FS, SQUEEZE } from './relief.js'; import { LINEUP_GLSL } from './lineup.js'; import { BILLOWS_GLSL } from './billows.js';
const f = x => Number.isInteger(x) ? x + '.0' : String(x);
export const RIP_B = 0.45; // height of the ripple tile as stored
export const SEA = 40000; // metres of water drawn to seaward and to each side: from a cliff of 110 m the horizon is 38 km off
export const GRID = [.35, .65, SEA]; // alongshore rows: linear, cubic (denser at the pocket) and the skirt out to the horizon, which leaves the rows near the wave as they are
export const rowZ = (k, zc, inner) => zc + inner * (GRID[0] * k + GRID[1] * k ** 3) + GRID[2] * k ** 15;
// h33, h31 and h21 follow "Hash without Sine", Copyright (c) 2014 David Hoskins (shadertoy.com/view/4djSRW); noised follows iquilezles.org/articles/morenoise, Copyright (c) 2017 Inigo Quilez. Both under the MIT License:
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
// The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
// The tone curve (tone, below, and in windviz.js) is Krzysztof Narkowicz's fit of ACES, CC0.
export const NOISE = `
float h11(float n){return fract(sin(n)*43758.5453);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 noised(vec3 x){vec3 i=floor(x),w=fract(x),u=w*w*w*(w*(w*6.-15.)+10.),du=30.*w*w*(w*(w-2.)+1.);
 float a=h31(i),b=h31(i+vec3(1,0,0)),c=h31(i+vec3(0,1,0)),d=h31(i+vec3(1,1,0)),e=h31(i+vec3(0,0,1)),f=h31(i+vec3(1,0,1)),g=h31(i+vec3(0,1,1)),h=h31(i+vec3(1));
 float k0=a,k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+g,k6=a-b-e+f,k7=-a+b+c-d+e-f-g+h;
 return vec4(k0+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));}
float vn2(vec2 p){vec2 i=floor(p),w=fract(p);w=w*w*(3.-2.*w);return mix(mix(h21(i),h21(i+vec2(1,0)),w.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1)),w.x),w.y);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`;
// ---- the wave: line-for-line counterpart of src/field.js ------------------------------
export const SURFACE = `
precision highp float;precision highp int;precision highp sampler2DArray;
uniform highp usampler2DArray uA0;       // the break's two sections side by side, so that one read gives both and each slice can blend them its own way. Layers: X Y X Y | label thickness twice | skyLo skyHi twice | u v twice
uniform vec4 uQ[4];                      // lo,scale of uA0 then uA1
uniform vec4 uB0;                        // lead back peakWidth lead's side over its width squared
uniform vec4 uB1;                        // - channel wrap C
uniform vec4 uB2;                        // wedge wedgeWidth(below 0: the crest feathers, for Nazare) spill trail
uniform vec4 uRx[2],uRz[2],uRa[2],uRp[2]; // chop: kx, kz, height and phase of eight waves
uniform vec4 uRg;                        // sum of their slopes, share of it along x, gain on the face, ripple height
uniform float uRb;                       // strongest ripples allowed
uniform vec4 uSh[2];                     // shelf: A z0 l0 half | m tread riser
uniform vec4 uBo[2];                     // boils: x z radius height now
uniform vec4 uB4;                        // surge: hold rate last (0: none, -1: none, and the foam lies long: Pipeline) edge
uniform vec3 uB6;                        // where it slows: e0 ea eb
uniform vec4 uB5;                        // beach: x z-slope turn, onward over the scale of the break; x 0 = none
uniform vec3 uJt;                        // jetty: z where x is 0, z-slope, share of the swell that passes it unbroken; x 0 = none
uniform vec4 uW[3];                      // prev,self,next: t-T, L, tu, zp
uniform vec4 uV[3];                      // m of the wave as a whole, seed td index
uniform vec4 uKind[3];                   // tan dx limit fast: how this wave breaks, see src/kinds.js
uniform vec4 uRide[3];                   // dir reach after wedge
const float BEND2=${f(BEND * BEND)};const int META=${META};const float CREST=${f(LM.crest)},TIP=${f(LM.tip)},CAVE=${f(LM.cave)},TOE=${f(LM.toe)},LAST=${f(COLS - 1)};
uniform float uFall;                     // 1: a lip falls at g however high the wave stands there, 0: at g times its height. See FALL in src/field.js
struct J{float fall,m,lag,away,te,tau,xr,shift,amp,open,push,life,thin,rise,row,crest,front,rear;vec4 meta;};
struct Prev{float crest,xr,open,te,foam,tau;};
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}${KELP_GLSL}
${LINEUP_GLSL}
${SLAB_GLSL}${ARM_GLSL}float softmin(float a,float b,float k){float d=abs(a-b)/k;return min(a,b)-k*log(1.+exp(-d));}
float rowOf(float t,float td){
 float r;if(t<=0.)r=${f(ROW_V)}*max(0.,1.+t/${f(T_PRE)});
 else if(t<=td)r=${f(ROW_V)}+${f(ROW_T - ROW_V)}*t/td;
 else r=${f(ROW_T)}+${f(ROWS - 1 - ROW_T)}*log(1.+${f(POST_K)}*min(1.,(t-td)/${f(T_POST)}))/${Math.log(1 + POST_K).toFixed(9)};
 return clamp(r,0.,${f(ROWS - 1.001)});}
vec4 pair(int col,float row,int layer){int r=int(row);return mix(vec4(texelFetch(uA0,ivec3(col,r,layer),0)),vec4(texelFetch(uA0,ivec3(col,r+1,layer),0)),row-float(r));} // both sections at once
vec2 blendXY(int col,float row,float m){vec4 q=pair(col,row,0);return uQ[0].xy+uQ[1].xy*mix(q.xy,q.zw,m);} // m: blend of the slice, J.m
vec2 blendUV(int col,float row,float m){vec4 q=pair(col,row,3);return uQ[0].zw+uQ[1].zw*mix(q.xy,q.zw,m);}
float blendLabel(int col,float row,float m){vec4 q=pair(col,row,1);return uQ[2].x+uQ[3].x*mix(q.x,q.z,m);}
vec4 atlas0(int col,float row,float m){return vec4(blendXY(col,row,m),blendUV(col,row,m));} // X Y u v
vec4 atlas1(int col,float row,float m){vec4 p=pair(col,row,1),q=pair(col,row,2);float c=clamp(m,0.,1.);return uQ[2]+uQ[3]*vec4(mix(p.x,p.z,m),mix(p.y,p.w,c),mix(q.xy,q.zw,c));} // label thickness skyLo skyHi
float beyond(float x,float z){float p=uB0.z;return x-uB6.x-(z>=0.?uB6.y:uB6.z)*(sqrt(z*z+p*p)-p);} // this and the next two: WaveField.slowed(), unslowed()
float slowed(float x,float z){float u=beyond(x,z);return uB4.z>0.&&u>0.?x+(uB4.y-1.)*(u-${f(SETTLE)}*(1.-exp(-u/${f(SETTLE)}))):x;}
float unslowed(float x,float z){float u=beyond(x,z),v=u/uB4.y,s=(1.-uB4.y)*${f(SETTLE)};if(uB4.z<=0.||u<=0.)return x;v=(u-s*(1.-exp(-v/${f(SETTLE)})))/uB4.y;v=(u-s*(1.-exp(-v/${f(SETTLE)})))/uB4.y;return x-u+v;}
float eased(float x){return x<=0.?0.:x<${f(FALL.EASE)}?x*x/${f(2 * FALL.EASE)}:x-${f(FALL.EASE / 2)};}
float plunge(float u,float r,float td){return r==0.?0.:r*(eased(u-(${f(FALL.FROM)}))-eased(u-(td+r*(${f(FALL.FROM + FALL.EASE / 2)}))/(1.+r)));}
J clockLite(int k,float z){ // everything that needs no texture
 vec4 w=uW[k],v=uV[k],q=uKind[k],r=uRide[k];J j;float zr=r.x*(z-w.w),pw=uB0.z,d=sqrt(zr*zr+pw*pw)-pw,u=d-q.w;
 float xr=(d+(r.z-1.)*.5*(u+sqrt(u*u+BEND2)+q.w-sqrt(q.w*q.w+BEND2)))*(zr>=0.?1.:uB0.y)*q.x;vec4 own=lumps(k,z,v.x,w.y);xr+=own.x;j.m=own.y;
 j.tau=(w.x-xr/uB1.w)/w.z;
 float past=zr>=0.?zr:-zr*${FAR_SIDE('uB0.y')},slow=0.,small=1.-.45*ss(r.y-uB1.y,r.y+uB1.y,past);j.open=ss(r.y-uB1.y,r.y+uB1.y,past-(uB2.w>0.?${f(TRAIL.ON)}:0.));if(uB2.w>0.){float u=max(0.,past-r.y);slow=(u<${f(2*TRAIL.BEND)}?u*u/${f(4*TRAIL.BEND)}:u-${f(TRAIL.BEND)})/uB2.w;small*=(1.-${f(TRAIL.LESS)}*ss(r.y+uB1.y,r.y+uB1.y+${f(TRAIL.OVER)},past));}
 float even=j.tau,fall=0.;if(uFall>0.&&q.z>=2.){float g=(uB2.y<0.?zr:min(zr,0.))/uB2.y;fall=uFall*(inversesqrt(clamp((uB2.x>0.?1.+uB2.x*r.w*(exp(-g*g)-1.):1.)*small*own.z,${f(FALL.LEAST)},${f(FALL.MOST)}))-1.);j.tau+=plunge(even-slow,fall,v.z);}j.fall=fall;
 float ld=z*abs(z)*uB0.w;j.xr=xr+q.y+(ld>0.?uB0.x*ld/sqrt(1.+ld*ld):-uB1.z*z*z/(1.+z*z*${f(1 / (WRAP * WRAP))}));float sand=0.,aside=0.,whole=0.;if(uB5.x>0.){float su=z-${f(SHORE)};sand=uB5.x+uB5.y*z+uB5.z*.5*(su+sqrt(su*su+${f(SHORE * SHORE)}));if(uB5.w>0.){aside=ss(${f(BESIDE[0])},${f(BESIDE[1])},j.open);whole=ss(${f(WHOLE[0])},${f(WHOLE[1])},j.open);}}
 float cap=mix(q.z<2.?mix(q.z,-1.5,ss(q.z+.8,q.z+4.,j.tau)):q.z,-1.5,uB2.w>0.?0.:sqrt(j.open)),top=min(v.z+${f(PASS.TO)},q.z),from=max(${f(PASS.LEAST)},${f(PASS.FROM)}-${f(PASS.DRIFT)}*max(0.,j.tau));if(q.z>=2.&&cap>from&&cap<top)cap=top-(top-from)*pow((top-cap)/(top-from),exp(clamp(j.tau/${f(PASS.RATE)},0.,${f(PASS.LAST)}))); // see passing() in src/field.js
 if(whole>0.){float u=j.tau-(${f(REST)})-(unslowed(sand-${f(NEAR)}-uB5.w*w.y,z)-j.xr-w.y*(${f(stands(REST))}))/(uB1.w*w.z);if(u>0.){float g=whole*(u<1.?.5*u*u:u-.5),v=g-max(q.z-cap,.5)+.5;cap+=g-(v<=0.?0.:v<1.?.5*v*v:v-.5);}} // let go near the shore: unslowed(), freed() and letGo() there
 j.te=softmin(j.tau-slow,cap,.35);{float u=even-slow+own.w/(uB1.w*w.z);j.lag=softmin(u+plunge(u,fall,v.z),cap,.35)-j.te;}j.away=uB1.w*w.z*(min(j.te+j.lag+${f(T_PRE)},0.)-min(j.te+${f(T_PRE)},0.)-j.lag);
 float a=max(aside,1.-ss(mix(10.,6.,j.open),mix(14.,9.,j.open),j.tau)),life=a;j.push=a; // see WaveField.life()
 if(uB4.z>0.){float s=(j.tau-softmin(j.tau,uB4.x,.35))*w.z,p=mix(pow(max(0.,1.-s/uB4.z),.6),1.,whole),keep=a+(q.z<2.?0.:1.-a)*(1.-ss(uB4.w,uB4.w+70.,z))*(1.-ss(.02,.4,j.open));float n=uB5.w>0.?1.-${f(GAP[0])}*ss(${f(GAP[1])},${f(GAP[2])},j.tau)*ss(${f(GAP[3])},${f(GAP[4])},j.open)*(1.-ss(${f(GAP[5])},${f(GAP[6])},j.open)):1.;j.push=keep*p*sqrt(n);life=keep*p*p*n;}
 float g=(uB2.y<0.?zr:min(zr,0.))/uB2.y,wedge=uB2.x>0.?1.+uB2.x*r.w*(exp(-g*g)-1.):1.;
 if(uB5.x>0.){float e=sand-${f(EARLY)}*(1.-whole)*ss(.1,.8,j.tau-j.te)*ss(-1.2,0.,j.te),X=mix(j.xr+w.y*min(1.05*j.tau,.66+.745*j.tau),whole>0.?slowed(j.xr+uB1.w*w.z*(j.tau-j.te)+w.y*(.66+(j.te<0.?1.05:.745)*j.te),z):0.,whole),q=1.-ss(e-mix(18.,45.,ss(1.5,4.,j.tau)*(1.-whole)),e+8.,X);if(uJt.x>0.){float s=uJt.x+uJt.y*X;q*=1.-ss(s-8.,s+6.,z)*(1.-uJt.z*(1.-ss(-1.2,0.,j.te)));}life*=q;j.push*=q;}
 j.rise=mix(uLe.x,1.,ss(uLe.y,uLe.z,j.tau));life*=j.rise;j.push*=j.rise;j.thin=wedge*small*(uLe.x<1.?1.:mix(.62,1.,ss(-13.,-6.,j.tau)))*own.z*wall(k,z,j.te+j.lag,v.z,w.x);j.amp=j.thin*life;j.thin=mix(j.thin,1.,ss(-5.,0.,j.te)*ss(-1.5,2.,cap)); // see WaveField.clock()
 j.life=life;j.shift=uB1.w*w.z*(min(j.te+${f(T_PRE)},0.)+(even-j.te));
 j.row=rowOf(j.te,v.z);return j;}
// Where the lip falls at g its clock is ahead of the crest's, which keeps its speed. A row of the solved section read by that clock lies this far (m, below 0) from where it would be on the even one, at clock te of the own wave. J.shift has it in it for the water of this moment; what is launched from a row of its own (spray, heads, veil, bubbles) has to add it, or it starts metres ahead of the water
float behind(J j,float te){if(j.fall==0.)return 0.;float p=0.;for(int i=0;i<6;i++)p=plunge(te-p,j.fall,uV[1].z);return -uB1.w*uW[1].z*p;}
J clock(int k,float z){vec4 w=uW[k],v=uV[k];J j=clockLite(k,z);j.meta=vec4(blendXY(META,j.row,j.m),0,0);j.crest=j.xr+j.shift+w.y*j.meta.x;if(k==1)j.away+=w.y*(blendXY(META,rowOf(j.te+j.lag,v.z),j.m).x-j.meta.x); // only the own wave needs it
 if(uB4.z>0.){float p=uB0.z,u=j.crest-uB6.x-(z>=0.?uB6.y:uB6.z)*(sqrt(z*z+p*p)-p);if(u>0.){float m=(uB4.y-1.)*(u-${f(SETTLE)}*(1.-exp(-u/${f(SETTLE)})));j.crest+=m;j.shift+=m;}} // WaveField.settle()
 return j;}
// How white the water still is: fades with the break clock, or with the surge where there is one.
float white(J j,float from,float to,float from0){return max(1.-ss(from,to,j.tau-from0),uB4.z>0.?.9*ss(2.,3.,j.te)*ss(0.,.4,j.push)*ss(uB4.x-1.,uB4.x+1.,j.tau):0.);}
// How long foam lies where a wave has been: until well after the next one has gone by, as it is the water that carries it, not the wave. A surge has its own clock.
float lying(J j){return uB4.z>=0.?white(j,9.,14.,0.):1.-ss(17.,27.,j.tau);}
// Foam is only left where the wave was still white when it went by, ago units of its clock before now: the clock of a dead wave runs on, and a white edge ran on with it to the beach.
float laid(float tau,float ago){return uB4.z>=0.?1.:1.-ss(11.5,14.5,tau-ago);}
// A broken wave is white for as long as it stands: its crest height j.meta.y goes from .12 m to .03, a front two to three times as tall. Without this the foam was gone while there were still metres of it, and it rolled in as a dark green step.
float stands(J j,float td){return uB4.z>=0.?0.:.95*ss(.03,.12,uW[1].y*j.amp*j.meta.y)*ss(.4,1.4,j.te-td);}
Prev prevClock;
J joints(float z){J j=clock(1,z),p=clock(0,z);j.meta.zw=blendUV(META,j.row,j.m);prevClock=Prev(p.crest,p.xr,p.open,p.te,lying(p),p.tau);j.front=.5*(j.crest+p.crest);j.rear=.5*(j.crest+clock(2,z).crest);return j;}
float chop(vec2 p,float n,out vec2 g){float h=0.,k=exp2(-n);g=vec2(0);for(int i=0;i<2;i++){vec4 q=uRx[i]*p.x*k+uRz[i]*p.y+uRp[i]+n*(2.1*(vec4(0,1,2,3)+4.*float(i))+1.),c=cos(q)*uRa[i];h+=dot(sin(q),uRa[i]);g+=vec2(dot(c,uRx[i])*k,dot(c,uRz[i]));}return h;} // n: which copy, see src/relief.js
float fade(J j,float x){return j.life/j.rise*ss(0.,.8*(j.crest-j.rear),x-j.rear)*ss(0.,.8*(j.front-j.crest),j.front-x);}
struct P{vec2 p;float row,label,m,sway;};
P section(J j,int col,float z,float torn){ // torn: ragged(), the same for the whole row
 vec4 w=uW[1],v=uV[1];float g=(float(col)-TIP)/7.,far=max(1.-ss(28.,45.,float(col)),ss(156.,180.,float(col))); // FAR in src/field.js
 float rag=exp(-g*g)*torn,row=rowOf(j.te+rag+far*j.lag,v.z);
 P o;o.row=row;o.m=j.m;o.sway=j.thin*j.thin*j.thin;vec2 q=blendXY(col,row,j.m);
 float x=j.xr+j.shift+far*j.away+w.y*(j.meta.x+q.x),y=w.y*j.amp*q.y;
 if(col<30)x=max(x,j.rear);else if(float(col)>CAVE)x=min(x,j.front);
 y*=ss(0.,.9*w.y,x-j.rear)*ss(0.,.9*w.y,j.front-x);
 o.p=vec2(x,y);o.label=x;return o;}
P section(J j,int col,float z){return section(j,col,z,ragged(z,j.te,uW[1].y,uV[1].y,uV[1].z));}
float labelAt(P p,int col){return p.label+uW[1].y*p.sway*blendLabel(col,p.row,p.m);}   // material coordinate: where this water started
int span(int c){int d=20-abs(c-56);return d>0?1+min(7,d>>1):1;}
${RELIEF_VS}
float dss(float a,float b,float x){x=(x-a)/(b-a);return x<=0.||x>=1.?0.:6.*x*(1.-x)/(b-a);}
float spread(float l,float fd){return ss(.01,.06,l)*ss(.015,.1,fd);}
vec2 lie(vec2 d,float fd){float l=length(d),k=spread(l,fd);return k>0.?mix(vec2(1,0),d/l,k):vec2(1,0);} // direction of the section, level where columns lie on top of each other
struct Bump{float h,l,z,rip,q;vec4 up;}; // displacement along the normal, its slopes along the label and z, strength of the ripples, squeeze
// Chop, steps and strength of the ripples at one place: the maths of WaveField.bumpy() and src/rough.js. ds: the section from the column behind to the one ahead, dl: change of label over it, fd: fade().
Bump bumps(J j,float c,float x,float z,float label,vec2 ds,float dl,float fd){
 float l=length(ds),ok=spread(l,fd),tx=lie(ds,fd).x,q=mix(1.,ok>0.?clamp(abs(dl)/l,.25,min(4.5,1./max(.2,1.-.8*j.thin))):1.,ok*fd*ss(0.,10.,min(c,LAST-c))),td=uV[1].z,W=ss(.05,.5+.5*ss(-1.6,-.6,j.te),tx),own=ss(0.,.015,fd),th=own*ss(-.5,-.1,j.te);Bump b=Bump(0.,0.,0.,0.,q,rises(c,j.te,td,q,tx,fd)); // up: strengths of the relief
 if(th>0.&&c>=0.){float s=20.*ss(td-.3,td+.2,j.te)-5.+13.*ss(-.4,.3,j.te);W*=1.-th*ss(46.,60.,c)*(1.-ss(131.+s,145.+s,c));}
 if(W<=0.||uRg.x<=0.)return b;
 float e=min(q,2.),on=c<0.?0.:own*ss(-3.,-1.,j.te)*ss(46.,62.,c)*(1.-ss(160.,182.,c)),G=(1.+.25*(sin(.083*x+.031*z+1.)+sin(.052*z-.049*x+4.)))*(1.-${f(DAMP)}*kelp(vec2(x,z)))*sqrt(q)*mix(1.,uRg.z,on),g=W*min(G,${f(CAP.chop)}/(uRg.x*sqrt(e*e*uRg.y+1.-uRg.y)));
 vec2 u=vec2(0),v=u;float h=0.;if(fd>0.){vec3 k=relCopies(.5*b.up.w);for(int m=0;m<2;m++){float s=m==0?k.y:k.z;if(s<1e-5)continue;vec2 g;h+=fd*s*chop(vec2(label,z),k.x+float(m),g);u+=s*g;}}if(fd<1.)h+=(1.-fd)*chop(vec2(x,z),0.,v);u=mix(v,u,fd)*g;b.h=h*g;b.l=u.x;b.z=u.y;b.rip=W*min(G*uRg.w,uRb/clamp(q,1.,${f(SQUEEZE)}));
 if(uSh[0].x>0.&&c>=0.){vec4 H=uSh[0],K=uSh[1];float a=(z-H.y)/H.w,st=(l>1e-4?abs(ds.y)/l:0.)/max(tx,.05),m=label-H.z-K.x*(z-H.y),e=K.y+K.z;if(abs(a)<1.&&m>0.&&m<e){
  float E=(1.-a*a)*(1.-a*a),A=H.x*W*clamp((${f(CAP.step)}-st)/(1.+${f(CAP.step)}*st)/(.577*q),0.,1.)*ss(0.,.25,fd)*ss(-2.4,-1.,j.te)*(1.-ss(.45*td,td,j.te)),s=ss(0.,K.y,m)-ss(K.y,e,m),sl=E*A*(dss(0.,K.y,m)-dss(K.y,e,m));b.h+=A*E*s;b.l+=sl;b.z+=A*s*-4.*a*(1.-a*a)/H.w-K.x*sl;}}
 for(int i=0;i<2;i++)if(uBo[i].w>0.){vec2 a=(vec2(x,z)-uBo[i].xy)/uBo[i].z;float d=dot(a,a),e=d>16.?0.:exp(-d),A=W*uBo[i].w;b.h+=A*(1.-.7*d)*e;a*=A*e*-2.*(1.7-.7*d)/uBo[i].z;b.l+=a.x;b.z+=a.y;}
 if(uAw>0.){vec3 a=W*arm(x,z);b.h+=a.x;b.l+=a.y;b.z+=a.z;}
 return b;}
${BILLOWS_GLSL}`;
export const PARITY_VS = `#version 300 es
${SURFACE}
in vec2 aP;out vec4 oP;out vec4 oB;void main(){int c=int(aP.x+.5);float z=aP.y;J j=joints(z);P p=section(j,c,z);int ca=max(c-span(c),0),cb=min(c+span(c),int(LAST));P a=section(j,ca,z),b=section(j,cb,z);vec2 ds=b.p-a.p;float lb=labelAt(p,c),fd=fade(j,p.p.x);
 Bump m=bumps(j,float(c),p.p.x,z,lb,ds,labelAt(b,cb)-labelAt(a,ca),fd);vec2 T=lie(ds,fd);m.h+=fd*billows(j,float(c),p.p,z,T).x;oP=vec4(p.p+m.h*vec2(c>0&&c<int(LAST)?-T.y*fd:0.,T.x)+vec2(0,relief(vec2(lb,z),m.up,-9.)),lb,j.te);oB=vec4(m.h,m.l,m.z,m.rip);gl_Position=vec4(0);}`;
export const PARITY_FS = `#version 300 es
precision mediump float;out vec4 c;void main(){c=vec4(1);}`;

// What is the same for all vertices of a row (one z): the clocks of the wave and its neighbours, the slice a little further on for the slope along the crest, how torn the lip is, and the noises that only know z and time.
// A row has 100 to 240 vertices, so src/engine.js works this out once per row, with these same lines, into a small texture (ROW_FS) and WATER_ROWS reads it. Where a phone cannot draw into 32-bit floats, WATER_VS works it out at each vertex.
export const ROW_TEXELS = 12;
const ROW = `
struct Row{J j,e;float torn,tornE,late,rag,tongue,n,m,air,white,old,lead;}; // e: the slice at z+.02L. late: how much later the foam comes. rag: how far it runs ahead
float rowAt(float k){float k3=k*k*k;return uGrid.x+uGrid.y*(GRID_A*k+GRID_B*k3)+GRID_C*k3*k3*k3*k3*k3;}
Row rowOfZ(float z){Row r;J j=joints(z);vec4 w=uW[1],v=uV[1];float L=w.y,e=.02*L,tq=w.x*sqrt(9.81*L)/L,tb=j.tau*1.5;r.j=j;r.e=clock(1,z+e);r.e.front=j.front+r.e.crest-j.crest;r.e.rear=j.rear+r.e.crest-j.crest;
 r.torn=ragged(z,j.te,L,v.y,v.z);r.tornE=ragged(z+e,r.e.te,L,v.y,v.z);r.late=.42*vn2(vec2(z*2.3/L+v.y*3.,v.y))+.16*vn2(vec2(z*7.9/L,v.y+4.));r.rag=.25+1.05*vn2(vec2(z*1.7/L+v.y,tq*.55))+.6*vn2(vec2(z*5.3/L,tq*1.1+3.));
 r.tongue=r.n=r.m=r.air=0.;if(uB2.y<0.){r.tongue=.62*vn2(vec2(z*2.6/L+v.y,tb))+.38*vn2(vec2(z*6.1/L-v.y,tb*1.7+9.));r.n=vn2(vec2(z*3.1/L+v.y*5.,tq*.35));r.m=vn2(vec2(z*9./L,v.y+tq*.8));}else if(uPieces>0.){r.n=vn2(vec2(z*3.7/L+v.y*3.,floor(v.y*50.)+3.));r.m=uPieces*ss(.35,.68,.78*vn2(vec2(z*1.35/L+v.y*7.,floor(v.y*50.)))+.22*vn2(vec2(z*4.7/L+v.y,floor(v.y*50.)+7.)));}/* how wide the white of a lip that crumbles is here. It keeps its place on the wave, so a piece only grows until it falls */if(uB1.x>0.)r.air=vn2(vec2(z*3.1/L+v.y,w.x*.6));
 r.white=max(white(j,7.,12.5,v.z),stands(j,v.z));r.old=lying(j);r.lead=atlas1(META,j.row,j.m).y;return r;}
`;
const ROW_GRID = `const float GRID_A=${f(GRID[0])},GRID_B=${f(GRID[1])},GRID_C=${f(GRID[2])};uniform vec4 uGrid; // zc inner rowStep foamLife
uniform float uPieces; // pieces in src/breaks.js
`;
export const ROW_FS = `#version 300 es
${SURFACE}
${NOISE}
${ROW_GRID}${ROW}
uniform int uRow;out vec4 o;void main(){Row r=rowOfZ(rowAt((gl_FragCoord.x-.5)*uGrid.z-1.));J j=r.j,e=r.e;Prev p=prevClock;int i=int(gl_FragCoord.y)-uRow;
 o=i==0?vec4(j.m,j.lag,j.away,j.te):i==1?vec4(j.tau,j.xr,j.shift,j.amp):i==2?vec4(j.open,j.push,j.life,j.rise):i==3?vec4(j.row,j.crest,j.front,j.rear):i==4?j.meta:i==5?vec4(p.crest,p.xr,p.open,p.te):i==6?vec4(p.foam,r.torn,r.tornE,r.late):i==7?vec4(e.m,e.lag,e.away,e.te):i==8?vec4(e.xr,e.shift,e.amp,e.meta.x):i==9?vec4(e.crest,r.rag,r.tongue,r.lead):i==10?vec4(r.n,r.m,r.air,r.white):vec4(r.old,j.thin,e.thin,p.tau);}`;
const ROW_READ = `
uniform highp sampler2D uRows;uniform int uRow;
#define ROWT(n) texelFetch(uRows,ivec2(x,uRow+n),0)
Row readRow(float k){int x=int((k+1.)/uGrid.z+.5);Row r;J j,e;vec4 a=ROWT(0);j.m=a.x;j.lag=a.y;j.away=a.z;j.te=a.w;a=ROWT(1);j.tau=a.x;j.xr=a.y;j.shift=a.z;j.amp=a.w;a=ROWT(2);j.open=a.x;j.push=a.y;j.life=a.z;j.rise=a.w;a=ROWT(3);j.row=a.x;j.crest=a.y;j.front=a.z;j.rear=a.w;j.meta=ROWT(4);
 a=ROWT(5);prevClock.crest=a.x;prevClock.xr=a.y;prevClock.open=a.z;prevClock.te=a.w;a=ROWT(6);prevClock.foam=a.x;r.torn=a.y;r.tornE=a.z;r.late=a.w;e=j;a=ROWT(7);e.m=a.x;e.lag=a.y;e.away=a.z;e.te=a.w;a=ROWT(8);e.xr=a.x;e.shift=a.y;e.amp=a.z;e.meta.x=a.w;a=ROWT(9);e.crest=a.x;r.rag=a.y;r.tongue=a.z;r.lead=a.w;
 a=ROWT(10);r.n=a.x;r.m=a.y;r.air=a.z;r.white=a.w;a=ROWT(11);r.old=a.x;j.thin=a.y;e.thin=a.z;prevClock.tau=a.w;e.front=j.front+e.crest-j.crest;e.rear=j.rear+e.crest-j.crest;r.j=j;r.e=e;return r;}
`;
export const WATER_VS = `#version 300 es
${SURFACE}
${NOISE}
const float COARSE=.04;
uniform float uGap;                      // gaps (breaks.js): Sunset
// Round heads with creases between them, 0 to 1.
float puffs(vec2 p){float a=1.-abs(2.*vn2(p)-1.),b=1.-abs(2.*vn2(p*2.1+5.)-1.);return .5+.62*(.5-a*a)+.30*(.5-b*b);}
// Where the foam of a wave begins, d metres in from the line it broke on. At first that is a line; the water stirs it, and in seconds it is ragged and wide. Sunset: bays and tongues of 10 to 40 m: seen from the drone the old foam ended in one ruled line, as if cut off
float begins(float d,float L,float age,vec2 p){float q=uB4.z>=0.&&uB2.x<=0.?0.:ss(1.,7.,age);if(q>0.&&d<5.*L)d-=q*2.6*L*vn2(p*.9/L);if(uGap>0.&&d<9.*L)d-=ss(0.,3.,age)*L*max(0.,5.*vn2(p*.31/L)+2.*vn2(p*.95/L+7.)-1.2);return ss(0.,L*(1.+1.6*q),d);}
${ROW_GRID}${ROW}in vec2 aG;                              // column code, alongshore parameter
uniform mat4 uVP;uniform vec3 uEye;
uniform vec4 uFr;                        // torn edge of the lip, see src/fringe.js
uniform vec2 uOuter;                     // 1 if this strip is the seaward / shoreward end
out vec3 vPos;out vec3 vN;out vec3 vT;out vec4 vUV;out vec4 vS;out vec4 vK;out vec4 vF;out vec4 vQ;out float vD;out vec3 vL;out vec4 vC;out vec3 vR;out float vE;out float vH;out vec3 vG; // vL, vC: relief, gradient of the label over the surface and strengths. vR: vD: which way along z the tube runs in | ripples: slope along T, along z, and how much they follow the label instead of x
//ROWS
invariant gl_Position;                   // the torn rim is drawn by a second program that has to meet this one, see WATER_BODY_FS
void main(){
 vE=0.;float k=aG.y,k3=k*k*k,z=rowAt(k);Row R=/*row*/rowOfZ(z)/**/;J j=R.j;vec4 w=uW[1],v=uV[1];float L=w.y;
 float rear=mix(j.rear,min(j.rear,j.crest)-${f(SEA)},uOuter.x),front=mix(j.front,j.front+9000.,uOuter.y);
 float c=aG.x;vec3 pos,N,T;vec4 aux=vec4(0,2.,0.,3.1416);float label,stretch=1.,dl=1.;vL=vec3(1,0,0);float tez=0.;vec2 ds=vec2(1,0),raw=ds;int col=int(clamp(c,0.,LAST)+.5);
 P p=section(j,col,z,R.torn);vec4 aux0=atlas1(col,p.row,j.m);aux0.x*=p.sway;p.label+=L*aux0.x;
 if(c<0.){float q=1.+c/21.;q=uOuter.x>.5?1.-pow(1.-q,4.):q;float x0=p.p.x;x0=max(x0,j.rear);float x=mix(rear,x0,q);pos=vec3(x,0,z);label=x+L*aux0.x;N=vec3(0,1,0);T=vec3(1,0,0);}
 else if(c>LAST){float q=(c-LAST)/13.;q=uOuter.y>.5?pow(q,3.5):q;float s=COARSE*(uGrid.y*(GRID_A+3.*GRID_B*k*k)+15.*GRID_C*k3*k3*k3*k3*k*k),e=min(.25*uB1.z*s*s,.5*(front-p.p.x));float x=mix(p.p.x,front+(.2*L+e)*(1.-uOuter.y),q);pos=vec3(x,-min(.02*e,1.)*q*(1.-uOuter.y),z);label=x+L*aux0.x;N=vec3(0,1,0);T=vec3(1,0,0);} // laps over the next strip, whose rows differ, or the sky shows through the joint
 else{
  int ca=max(col-span(col),0),cb=min(col+span(col),int(LAST));P a=section(j,ca,z,R.torn),b=section(j,cb,z,R.torn);float e=.02*L;P q=section(R.e,col,z+e,R.tornE);tez=(R.e.te-j.te)/e;
  ds=raw=b.p-a.p;dl=labelAt(b,cb)-labelAt(a,ca);float l=max(length(ds),1e-4);if(l<1e-3*L)ds=(c<30.||c>TOE||p.p.x>j.front-.01*L||j.te>v.z+2.||j.amp<.25?vec2(1e-2,0.):vec2(1e-3,-1e-2))*L*.1,l=length(ds);
  stretch=clamp(dl/l,.12,1.6);T=vec3(ds/l,0);
  vec3 dz=vec3(q.p-p.p,e);N=normalize(cross(dz,vec3(ds,0)));{vec3 W=cross(N,T);float s=dl/l,g=dot(dz,W);vL=s*T+(abs(g)>1e-3*e?clamp((labelAt(q,col)-p.label-s*dot(dz,T))/g,-4.,4.):0.)*W;}pos=vec3(p.p,z);label=p.label;aux=mix(aux,aux0,j.life);} // a wave that has sunk away shades nothing
 // ---- foam state from the break clock ----
 // shore: beside the reef the wave of Jaws or Waimea breaks after all, on the beach. Without this it fell as clear water and left nothing
 float post=j.te-v.z,shore=uB5.w>0.?ss(${f(WHOLE[0])},${f(WHOLE[1])},j.open)*ss(-1.4,-.6,j.te):0.,reefOn=max(1.-ss(.7,1.,j.open),shore),sp=sqrt(9.81*L),tq=w.x*sp/L;
 float dx=pos.x-j.crest,dC=dx/L,cb=.72*sp,dist=pos.x-(j.xr+j.shift+L*(j.meta.x+j.meta.z)),pb=post,rg=1.;
 float body=0.,film=0.,seam=1.,lead=0.;                  // thick aerated water; 0 where the lip meets the trough
 if(c>=0.&&c<=LAST&&post>-.05-uB2.z&&reefOn>0.){
  // ragged alongshore: pb delays the whitening, rg sets how far each tongue of foam runs ahead
  pb-=R.late;if(c>TIP)rg=R.rag;
  float outer=ss(CREST-10.,TIP,c)*(1.-ss(TIP+2.,TIP+8.,c)),cyy=j.meta.w*L*j.amp,top=j.meta.y*L*j.amp;
  float pc=pb+uB2.z;body=outer*ss(-.02,.75,pc+.5*uB2.z*(R.rag-.9)-.30*(1.-.8*uB2.z)*(TIP-c)/(TIP-CREST));seam=ss(.02,.30,length(vec2(dist,pos.y-cyy))/L);
  if(c>CAVE)body=max(body,ss(-.06,.35,pb)*exp(-pow(max(0.,dist)/(L*(.20+.06*min(post,3.))*rg),2.))*ss(-.25*L,-.02*L,dist));
  if(c>CAVE&&uB2.y<0.){lead=R.lead+uBy.y*12.*max(0.,R.tongue-.36)*ss(.2,1.,post); // tongues of foam run out along the foot and are left behind, new ones all the time
   body=max(body,ss(-.02,.18,post)*(1.-ss(lead,lead+.08+.10*rg,dist/L)));}else if(uB2.y<0.)body=max(body,ss(.3,.9,pb)*ss(CREST-18.,CREST-6.,c));else if(uSl.x>0.)body=max(body,ss(.05,.5,pb)*ss(CREST-18.,CREST-6.,c)*(1.-ss(TIP+2.,TIP+8.,c))); // the splash is a wall of white water, as far as it reaches
  float far=.02+max(0.,post)*(.8*rg+1.2*max(0.,R.tongue-.3)); // the white of the roller runs out from the foot of the lip. White at once as far as it reaches, the water before him turned to foam between two pictures
  if(c>CAVE&&uBw.z>0.)body=max(body,min(1.,uBw.z)*ss(-.03,.10,post)*(1.-ss(3.,5.,post))*ss(-.10,-.02,dist/L)*(1.-ss(min(.40,far-.10),min(.50+.12*rg,far+.06*rg),dist/L))); // the roller of src/billows.js is white from the moment of the landing
  float collapse=ss(.9-.45*uBw.z,1.9-.7*uBw.z,pb);if(c>TIP)body=max(body,collapse*(1.-ss(CAVE+6.,CAVE+14.+20.*rg,c)));
  if(c>CAVE){float run=uB2.z>0.?1.-ss(.45*post,.45*post+.14+.12*rg,dist/L):1.; // where the lip lands high on the face the white runs down from there, it is not at the foot at once
   body=max(body,run*ss(-.04,.16,mix(post,pb,.3))*(1.-ss(3.,5.5,post))*max(ss(.004,.03+.05*rg,pos.y/L),ss(.02,.06+.03*rg,(pos.y-cyy)/L)*(1.-ss(.3,.45+.3*rg,dist/L)))*ss(-.05*L,.03*L,dist)*.9);film=run*.78*max(ss(-.06,.6,pb),min(1.,uBw.z)*ss(-.05,.08,post)*(1.-ss(far-.12,far+.10*rg,dist/L)))*exp(-pow(max(0.,dist)/(L*(.55+.10*min(post,4.))*rg),2.))*reefOn*(1.-ss(5.,11.,post));} // thrown water is white, also down in the trough where the lip landed; a thin film runs out ahead of it
  if(c>TIP&&uB4.z<0.)body=max(body,ss(3.,6.,post)*ss(.04,.16+.22*rg,pos.y/max(top,.05))); // later on the whole front of what still stands, down to a ragged foot
  if(c<=CREST)body=max(body,ss(.6-.55*uB2.z,2.0-1.1*uB2.z,pc)*exp(-pow(dC/(-.55),2.)*(1.+5.*uB2.z)));else if(c<=TIP)body=max(body,.92*ss(.9-.75*uB2.z,2.4-1.5*uB2.z,pc+.6*uB2.z*(R.rag-.9))); // uB2.z: how much sooner a wave that spills is white from the crest down
  body*=reefOn*max(R.white,shore);
 }
 float piece=uPieces>0.?R.m:0.;
 if(uB2.z>0.&&c>CREST&&c<TOE&&j.te>-1.6&&reefOn>0.){float u=(j.meta.y*L*j.amp-pos.y)/max((j.meta.y-j.meta.w)*L*j.amp,.02*L),run=(j.te+1.6)/(v.z+1.6);run*=run;if(uPieces>0.)run*=mix(1.,mix(.3,1.5,piece),uPieces*(1.-ss(.5*v.z,v.z,j.te)));body=max(body,reefOn*R.white*uB2.z*ss(0.,.03+.4*min(1.,run),run*(1.15+.8*(R.rag-.9))-u)*(1.-ss(.02,.12+.1*rg,dist/L)));} // a wave that spills: the white runs down the face from the crest while the lip falls, and is at the foot when it lands. Without it the lip hung as a cloth over a bare dark face, and the landing was a second white below
 if(uB2.y>=0.&&c>CREST&&c<CAVE&&j.open>.02&&j.te>0.)body=max(body,ss(.10,.55,j.open)*ss(.1,.75*v.z,j.te)*ss(CREST+4.,TIP-8.,c)*(1.-ss(CAVE-24.,CAVE-4.,c))*white(j,7.,12.5,v.z)); // the last metres of the break: the lip is a hand or two thick there and falls as white water, inside and out
 float feather=(c>=0.&&c<=LAST)?exp(-pow((c-TIP)/(c<TIP?10.:6.),2.))*ss(-.45,.45,j.te)*reefOn*(1.-ss(.4,1.,post)):0.;
 if(uPieces>0.&&c>CREST-20.&&c<=LAST){float back=c>CREST?(TIP-c)/(TIP-CREST)*.15:.15+(j.crest-pos.x)/L,wide=mix(.02,.39,piece*uPieces);feather=c>TIP?feather:mix(.95*(1.-ss(.45*wide,wide,max(back,0.))),.80*(1.-ss(.0,wide*(.9+1.7*R.n*(1.-ss(-.5,.7,j.te)))+.05*R.n,max(back,0.))),ss(.3*wide,.8*wide,back))*ss(-.45-1.3*piece,.25-1.1*piece,j.te)*reefOn*(1.-ss(.4,1.,post));} // a lip that crumbles: here a band of white over a metre wide lies over the crest, a few metres on it is a hand's breadth, and it begins sooner where it is wide. What it leaves behind the crest thins out over up to a few times that width, unevenly (R.n), or the back edge is a comb
 if(uB2.y<0.&&uKind[1].z>2.&&c>=0.&&c<=LAST){float n=R.n,m=R.m,d=(j.meta.y*L*j.amp-pos.y)/L,gone=1.-ss(1.1,1.9,post);
  // Nazare. The crest feathers for seconds along a wide stretch, a thin white band; then the lip falls as a torn curtain, white from the top and along its edge, green between.
  float band=ss(CREST-9.,CREST+1.,c)*(1.-ss(.012,.03+.05*m*ss(-1.5,.3,j.te),d))*(1.-ss(TIP+3.,TIP+9.,c));feather=max(feather,ss(-2.4,-.6,j.te+.9*(n-.5))*band*gone*reefOn);
  float fall=ss(-.05,.35,j.te+.3*(n-.5)),edge=ss(TIP-9.,TIP-1.,c)*(1.-ss(TIP+3.,TIP+16.,c)),sheet=ss(CREST-16.,CREST-7.,c)*(1.-ss(TIP+15.,TIP+32.,c));feather=max(feather,reefOn*gone*fall*sheet*(1.+.4*clamp(.7*n*m+.6*edge+.6*(1.-ss(.0,.2,d))+.8*(1.-ss(.45,1.1,j.te+.4*(m-.5))),0.,1.)));} // above 1: how white the curtain is, see WATER_FS
 if(uB1.x>0.&&c>=0.&&c<=LAST)feather=max(feather,min(1.,uB1.x)*.85*exp(-pow((c-TIP)/(c<TIP?12.:9.+14.*ss(-1.,.3,j.te)),2.))*ss(-1.9,-.3,j.te)*reefOn*(1.-ss(.4,1.,post))*(.35+.65*R.air)); // onshore wind: the crest crumbles before it throws
 if(uKind[1].z<2.&&c>=0.&&c<=LAST){float s=(z-w.w)/(1.7*L),low=mix(TIP+2.,CAVE+16.,ss(.4,3.5,j.tau));feather=max(feather,exp(-s*s)*ss(CREST-6.,CREST+6.,c)*(1.-ss(low-16.,low,c))*ss(-.1,.5,j.tau)*(1.-ss(2.5,5.5,j.tau)));} // a wave that only caps: a patch of foam at the peak slides part way down and dies
 // time since whitewater last passed this patch of water, from this wave or the one before it; both strips of a joint use the same formula
 float ownAge=(j.crest-pos.x)/cb,own=(uB4.z==0.?ss(0.,.7*L,pos.x-j.xr+(.45+.8*ss(1.,6.,ownAge))*L-.7*L*vn2(vec2(pos.x,z)*1.7/L)):begins(pos.x-j.xr-.3*L,L,ownAge,vec2(pos.x,z)))*(uB4.z==0.?ss(.1,.6,post):ss(.4,1.2,post))*(1.-ss(.7,1.,j.open));
 Prev pj=prevClock;float Lp=uW[0].y,pAge=(pj.crest-label)/(.72*sqrt(9.81*Lp)),pr=begins(label-pj.xr-.3*Lp,Lp,pAge,vec2(label,z))*(uB4.z>=0.?(1.-ss(.25,.75,pj.open))*ss(.4,1.2,pj.te-uV[0].z):(1.-ss(.0,.6,pj.open))*ss(.4,mix(1.2,9.,ss(2.,6.,pAge)),pj.te-uV[0].z-(pj.open>0.?5.*vn2(vec2(label,z)*1.3/Lp)*ss(2.,6.,pAge):0.)));
 float resid=max(own*exp(-max(ownAge,0.)/uGrid.w)*ss(-.34*L,-.06*L,j.crest-pos.x)*R.old*laid(j.tau,max(ownAge,0.)/w.z),pr*exp(-max(pAge,0.)/uGrid.w)*step(j.crest-.2*L,pos.x+1e-3)*pj.foam*laid(pj.tau,max(pAge,0.)/uW[0].z)*(1.-(uB4.z>=0.?0.:.9)*(1.-ss(.9*L,1.9*L,pos.x-j.crest))*ss(-3.5,-1.5,j.te)*(1.-ss(0.,1.,post)))); // the last: a wave about to throw draws the water before it up its face, and the foam of the wave before is pulled thin
 if(uB5.w>0.&&max(j.open,pj.open)>${f(WHOLE[0])}){float su=z-${f(SHORE)},x0=uB5.x+uB5.y*z+uB5.z*.5*(su+sqrt(su*su+${f(SHORE * SHORE)}))-.65*(${f(NEAR)}+uB5.w*L);resid=max(resid,max(shore*ss(.1,.8,post)*begins(pos.x-x0,.7*L,ownAge,vec2(pos.x,z))*exp(-max(ownAge,0.)/uGrid.w)*ss(-.34*L,-.06*L,j.crest-pos.x),ss(${f(WHOLE[0])},${f(WHOLE[1])},pj.open)*ss(.4,1.2,pj.te-uV[0].z)*begins(label-x0,.7*Lp,pAge,vec2(label,z))*exp(-max(pAge,0.)/uGrid.w)*step(j.crest-.2*L,pos.x+1e-3)));} // and the foam it leaves lies from there to the sand
 if(uB4.z==0.)resid*=1.+1.9*(1.-ss(4.,10.,ownAge+1.6*(vn2(vec2(pos.x,z)*2.1/L)-.5)))*step(pos.x,j.crest)*ss(.4,1.2,post); // Teahupo'o: what the front has crossed in the last seconds is closed white, with no water between; only then does it open into lace
 // Nazare: waves of the same train broke here before those two, and their foam is still about: a grey skin, thinner with each. The sum of all of them, if they come .77 of a foam life apart
 float skin=0.;if(uB2.y<0.)skin=.85*max(ss(0.,1.4*L,pos.x-j.xr-.1*L-2.2*L*vn2(vec2(pos.x*.9,z*.55)/L)*ss(1.,7.,ownAge))*reefOn*exp(-max(ownAge,0.)/uGrid.w)*ss(-.34*L,-.06*L,j.crest-pos.x),ss(0.,1.4*Lp,label-pj.xr-.1*Lp-2.2*Lp*vn2(vec2(label*.9,z*.55)/Lp)*ss(1.,7.,pAge))*(1.-ss(.25,.75,pj.open))*exp(-max(pAge,0.)/uGrid.w)*(1.-ss(0.,.9,(j.crest-.2*L-pos.x)/max(j.crest-.2*L-j.rear,1.)))); // it rides over a wave that has not broken yet, and is gone where the next strip begins, which knows nothing of it
 rowGap=uGrid.z*(uGrid.y*(GRID_A+3.*GRID_B*k*k)+15.*GRID_C*k3*k3*k3*k3*k*k);
${SLAB_VS}${FRINGE_VS} if(uOuter.y>.5)resid*=1.-ss(L*3.,L*14.,pos.x-j.crest);
 float kk=fade(j,pos.x);Bump bm=bumps(j,c>LAST?-1.:c,pos.x,z,label,raw,dl,kk);{vec2 t=lie(raw,kk);float near=1.-ss(300.,1100.,distance(pos,uEye));bm.h*=near;pos+=vec3(c>0.&&c<LAST?-t.y*kk*bm.h:0.,t.x*bm.h,0); // chop is under a pixel far out, where the mesh is too coarse for it
  {float dzr=uGrid.y*(GRID_A+3.*GRID_B*k*k)*uGrid.z,dcs=.75*length(raw)/float(span(col));vC=bm.up;float rn=near*(1.-ss(600.,1000.,distance(pos,uEye)/length(vec3(uVP[0].y,uVP[1].y,uVP[2].y))/max(bm.up.x+bm.up.y,1e-3)));if(rn>0.)pos.y+=rn*relief(vec2(label,z),bm.up,log2(max(max(dzr,.5*dcs)*8.,1e-3)));} // relief: waves shorter than the mesh can carry are left to the light, and so are those under a pixel high on the screen (length: of the lens)
  {float d=distance(pos,uEye);near*=mix(1.,1.7*ss(.30,.75,vn2(mat2(.0105,.0047,-.0089,.0201)*pos.xz)),ss(70.,240.,d));}/* for the light alone: far off the eight waves stand as level bands over the whole width. Waves come in groups: strong in one patch, gone in the next */N=normalize(N-T*bm.l*bm.q*near-vec3(0,0,bm.z*near));vR=vec3(bm.rip*bm.q/stretch,bm.rip,kk);}
 float lift=0.;if(c>=0.&&c<=LAST&&kk>0.){vec2 t=lie(raw,kk);vec3 m=kk*billows(j,c,p.p,z,t,0.,R.lead);if(m.x!=0.){pos+=vec3(-t.y*kk*m.x,t.x*m.x,0);m.z+=kk*clamp(billowRoll.y*tez,-1.5,1.5);N=normalize(N-T*m.y-vec3(0,0,m.z));lift=clamp((m.x-kk*billowRoll.x)/(uBw.x*L),-.4,1.);}} // lumps of whitewater, as in WaveField.bumpy()
 vG=N;
 // Whitewater frame: sd runs over the crest and down the front, so the roller can pour down it for ever without a reset.
 // Foam behind the crest and ahead of the toe sits on still water instead (world x). roll says which of the two rules.
 float bump=0.,sd=dx+ss(CREST-4.,CREST+10.,c)*(j.meta.y*L*j.amp-p.p.y*(c>CAVE&&uB2.y>=0.?.25:1.)),roll=0.,xs=pos.x;vec2 pw=vec2(1);
  // Each wave leaves the water about L further in. Texture coordinates count those shifts, so foam and ripples stay put when the next strip takes over.
 float Lf=uB1.w*uB1.w/${f(C0 * C0 * 9.81)},tex=label-Lf*v.w-(1.-kk)*(dx<0.?Lf+L*aux0.x:ss(TOE,LAST,c)*L*aux0.x);
 if(uB4.z<0.&&post>2.)tex=mix(label-L*aux0.x-Lf*(v.w+1.-ss(-2.5*L,1.5*L,dx)),tex,ss(0.,.5,j.life)); // the count goes up at the crest. On a wave that has sunk away nothing hides it there: two thin lines, like a ladder on the flat water. So it is spread out, and over half its life: in less the pattern ran so fast that it shimmered
 vH=skin;if(resid>.004||uB2.y<0.)pw=mix(pw,vec2(vn2(vec2(tex,z)*.62/Lf),vn2(vec2(z,tex)*1.7/Lf)),uB2.y<0.?1.:ss(.004,.25,resid));  // slow noise: patches of open water between the foam, and the warp of its texture
 if(body>.02){
  roll=ss(-.34*L,-.02*L,dx)*(1.-ss(-.04*L,.24*L,dist-lead*L)*ss(.7,1.6,post));
  float fz=pow(L/10.,.35)/L,fr=4.6*fz,old=1.-ss(2.5,8.5,post);
  vec4 n1;vec3 gr=vec3(0);float zq=z*fr+v.y*7.;
  if(roll>.004){n1=noised(vec3(sd*fr-tq*.5*L*fr,tq*.45,zq));bump=roll*n1.x;gr=roll*n1.yzw*fr;}
  if(roll<.996){n1=noised(vec3(xs*fr,tq*.35+5.,zq));bump+=(1.-roll)*n1.x;gr+=(1.-roll)*n1.yzw*fr;}
  bump=mix(.5,bump,old);gr=vec3(gr.x,-gr.x*roll*step(CREST,c),gr.z);
  float shut=ss(.35,1.3,post)*(uB2.y<0.?.3:.75)*(uB4.z<0.?ss(.1,.8,body):1.),A=.026*(1.+max(0.,uB2.z))*L*old*body*mix(seam,1.,ss(.9,1.6,post));N=normalize(mix(N,normalize(vec3(clamp(dx/(.55*L),-.35,1.),.75,0.)),shut)); // small lumps, for the eye only: the large ones are in src/billows.js. At Pipeline as much as there is foam: with a trace of it clear water was lit as a steep front, a dark green step with a hard edge
  pos+=N*A*(c>TIP&&c<CAVE?0.:(bump-.45)*2.);N=normalize(N-A*1.7*(gr-dot(gr,N)*N));
  bump=mix(bump,.25+.62*lift,.6*ss(.1,.5,post));}
 if(uB2.y<0.&&uKind[1].z>2.&&feather>.02&&c>CREST-18.&&c<TIP-3.){/* Nazare: the top of a lip that falls white is not a ruled line against the sky: it stands in lumps, up to .05 L out and .01 in, that go over the edge with the water. For the eye only, not where he rides: src/field.js knows nothing of it */float w1=min(feather,1.)*ss(CREST-18.,CREST-9.,c)*(1.-ss(TIP-20.,TIP-4.,c));vec2 q=vec2(z,.8*sd-.30*tq*L)*6.5/L+v.y*7.;float h=.62*vn2(q)+.38*vn2(q*2.3+3.)-.42;pos+=N*L*.045*w1*2.*max(h,-.12);}
 if(uB2.z>0.&&c>CREST+6.&&c<=LAST&&post>.3){vec2 e=(pos.xy-vec2(j.crest+L*j.meta.z,L*j.amp*j.meta.w))/L;float w=ss(.42,.05,length(e))*ss(.3,1.4,post)*(1.-ss(5.,9.,post));if(w>.001){vec2 q=vec2(z*3.4/L+v.y*7.,.35*tq);pos.xy+=L*w*vec2(.18,.05)*(vec2(.6*vn2(q)+.4*vn2(q*2.7+3.),.6*vn2(q+17.)+.4*vn2(q*2.7+29.))-.5)*2.;}} // Steamer, Rincon: the joint of the fallen lip and the foot, where src/billows.js lifts nothing, was one ruled crease along the whole white wall. Both sides are bent by the same shift, which hangs on the place alone, so no slit can open. For the eye only: src/field.js knows nothing of it
 if(uB2.z>.75&&c>CREST-8.&&c<=LAST&&post>.1&&body>.02){vec2 e=(pos.xy-vec2(j.crest+L*j.meta.z,L*j.amp*j.meta.w))/L;float w=.06*L*body*ss(.03,.22,length(e))*ss(.1,.8,post)*(1.-ss(4.,8.,post));vec2 q=vec2(z,pos.x-j.crest-pos.y-.5*tq*L)*4.6/L+v.y*7.;float d=.12,h=puffs(q),hz=(puffs(q+vec2(d,0))-h)/d,hs=(puffs(q+vec2(0,d))-h)/d;pos+=N*w*(h-.5)*2.;vec3 g=vec3(T.x*(T.x-T.y)*hs,T.y*(T.x-T.y)*hs,hz)*w*2.*4.6/L;N=normalize(N-(g-dot(g,N)*N));} // Steamer: smaller lumps on the broken water, up to .055 L (24 cm) out and in, for the eye only, as those above; none at the joint, or a slit would open. Its low wall was one smooth mound, and lumps as small as these in src/billows.js, where the board feels them, cost paddled starts
 {float wp=1.5*sqrt(L/10.)*bump;vQ=vec4(sd+wp,xs-wp,roll,pw.x);} // bent by the lumps, which hides the tiling
 // The water behind the face. Where the lip is about to go, a straight ray in leaves the wave on one column and stays inside on the next, and the light through it would end in a hard line. So there it thickens evenly down from the crest, and thins as the throw comes near.
 if(c>CREST&&c<=LAST){float dn=max(0.,j.meta.y*j.amp-pos.y/L),thru=min(2.,mix(3.,9.,ss(.3,.9,j.te))*dn+6.*dn*dn+2.*(1.-ss(-.8,.4,j.te)));aux.y=mix(aux.y,thru,ss(CREST+20.,CREST+40.,c)*max(1.-ss(.1,.5,j.te),ss(CAVE-16.,CAVE-4.,c))*(1.-ss(v.z,v.z+.5,j.te)));}
 vD=clamp((w.w-z)/(.8*L),-1.,1.);vPos=pos;vN=N;vT=T*stretch;vUV=vec4(tex+ext,z,label,pw.y);vS=vec4(c,post,j.te,pos.y/L);vK=vec4(aux.y*L,aux.z,aux.w,body);vF=vec4(max(resid,film),feather,bump,reefOn);
 gl_Position=uVP*vec4(pos,1);
 if(uSl.x>0.&&c>TIP&&c<90.){vec4 q=uVP*vec4(pos+normalize(pos-uEye)*.04*L*ss(TIP,TIP+2.,c)*(1.-ss(86.,90.,c)),1);gl_Position.z=q.z/q.w*gl_Position.w;} // The two sides of the lip lie close together near its torn edge, and in the coarse triangles far from the crest line's rows the inner one came through the white outer one as a grey slit with ruled sides. It is ordered a little further from the eye than it stands; its place is not changed
 if(uFr.w>2.)gl_Position.z=gl_Position.w*.999999; // see PLUG in src/fringe.js
}
`;
export const WATER_ROWS = WATER_VS.replace('//ROWS', ROW_READ).replace('/*row*/rowOfZ(z)/**/', 'readRow(k)');
import { SKY_FN, SKY_BASE, CLOUD_FS, CLOUD_READ, shadedVS, shadedFS } from './clouds.glsl.js'; export { SKY_FN }; export const CLOUDS_FS = CLOUD_FS(NOISE);
export const TONE = `
vec3 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 onFoam(vec3 s){return mix(s,dot(s,vec3(.3,.5,.2))*vec3(1.10,1.21,1.32),.75*smoothstep(-.1,.25,(s.b-s.r)/max(s.b,1e-3)));} // the light of the sky as white water in shade gives it back: most of what falls there has been on sunlit foam, spray, cloud and sea before, so it is far less blue than the sky
`;
export const SKY_VS = `#version 300 es
in vec2 aP;out vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,1.,1.);}`;
export const SKY_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform mat4 uInv;uniform float uExp;uniform highp sampler2D uEnv;uniform vec3 uDeep,uScat;uniform float uFar;uniform float uFarSun; // uFarSun: share of the sun that passing clouds leave out there | uFar: height of the eye
${NOISE}${SKY_FN}${CLOUD_READ}${TONE}${AIR}
void main(){vec4 a=uInv*vec4(vP,1,1);vec3 d=normalize(a.xyz/a.w);vec3 c=cloudsRead(d,skyBase(d));float m=max(dot(d,uSun),0.);c+=uSunCol*exp(-7.*cloudK)*(1.-closed())*(6.*smoothstep(.99993,.99999,m)+.5*pow(m,1500.));if(d.y<-.002){float az=atan(d.z,d.x)*.15915494+.5;c=skyBase(normalize(vec3(d.x,.012,d.z)));
 if(uFar>0.){vec3 light=mix(uHor,uZen,.45)+uSunCol*uFarSun*(.35+.65*max(uSun.y,0.));float F=.02+.255*pow(1.+d.y,2.62);
  c=mix(mix(uDeep*(.35+light)+uScat*light*.07,textureLod(uEnv,vec2(az,asin(min(-d.y,1.))*.31830989+.5),5.6).rgb,F),c,1.-clearness(uSkyP.x,uFar/-d.y,0.,uFar));}}
 o=vec4(tone(c),1);}`; // past the end of the water, and where two strips of it do not quite meet: a flat rough sea as WATER_FS would draw it, in the same haze. The sun's disc is seen through the cloud in front of it: a thick one leaves only the glow
export const ENV_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;
${NOISE}${SKY_FN}
void main(){float az=vP.x*3.14159265,el=vP.y*1.5707963;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));d.y=abs(d.y);o=vec4(skyFull(d),1);}`;
// Tileable detail: rg = slope, b = height. 160 waves, no two alike, from 4 to 60 to a tile. Far off only the longest are wider than a pixel: with 2 to a tile that was five to twelve waves, and the sea lay in even rows like corduroy. So the tile is large, and the longest come in softly
export const DETAIL_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;
float h(float n){return fract(sin(n*91.7)*43758.5453);}
void main(){vec2 p=vP*3.14159265;float H=0.;vec2 g=vec2(0);for(int i=0;i<160;i++){float a=float(i),m=3.6*exp2(4.1*(a+.5)/160.),th=(fract(a*.61803399)-.5)*3.6+.3;vec2 k=floor(vec2(cos(th),sin(th))*m+.5);float l=length(k),A=smoothstep(2.5,6.,l)/l;float ph=dot(k,p)+h(a+13.)*6.283;float s=sin(ph);H+=A*s;g+=A*cos(ph)*k;}
 o=vec4(g*.0366+.5,H*.43+.5,1);}`;
// The ripple tile of src/rough.js: rg = slope, b = height
export const RIPPLE_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform vec4 uM[${RIPPLES.length}];uniform float uTop;
void main(){vec2 p=(vP*.5+.5)*6.28318531,g=vec2(0);float H=0.;for(int i=0;i<${RIPPLES.length};i++){vec4 m=uM[i];float q=dot(m.xy,p)+m.w;H+=m.z*sin(q);g+=m.z*cos(q)*m.xy;}o=vec4(g*${f(+(2 * Math.PI / TILE.size).toFixed(8))}/uTop*.5+.5,H*${f(RIP_B)}+.5,1);}`;
// Tileable foam: r = lace network, g = bubbles, b = broad blotches, a = billow height
export const FOAM_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;
vec2 h2(vec2 p,float n){p=mod(p,n);vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec2 cell(vec2 u,float n){vec2 p=u*n,i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=g+h2(i+g,n)-f;float d=dot(q,q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
float vn(vec2 u,float n){vec2 p=u*n,i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i,n).x,h2(i+vec2(1,0),n).x,f.x),mix(h2(i+vec2(0,1),n).x,h2(i+vec2(1),n).x,f.x),f.y);}
float fb(vec2 u,float n){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(u,n);n*=2.;a*=.5;}return s;}
void main(){vec2 u=vP*.5+.5;vec2 w=u+.10*vec2(fb(u,5.)-.5,fb(u+.37,5.)-.5)+.035*vec2(fb(u,19.)-.5,fb(u+.71,19.)-.5);
 vec2 a=cell(w,8.),b=cell(w+.13,19.),c=cell(w+.31,45.);float v1=fb(u+.5,6.),v2=fb(u+.21,9.),fine=fb(u,52.);
 float e1=.62*(1.-smoothstep(0.,.10+.55*v1,a.y-a.x))+.55*smoothstep(.34,.80,a.x),e2=.60*(1.-smoothstep(0.,.10+.6*v2,b.y-b.x))+.55*smoothstep(.34,.78,b.x),e3=.6*(1.-smoothstep(0.,.45,c.y-c.x))+.5*smoothstep(.3,.75,c.x);
 float lace=clamp(e1*(.30+.95*v2)*.9+e2*(.25+.9*v1)*.55+e3*.28-.42*(1.-fine)+.10,0.,1.);
 float bub=1.-cell(u,110.).x;float bl=smoothstep(.25,.75,fb(u,4.));float bi=0.;{float s=.5,n=7.;for(int i=0;i<4;i++){vec2 q=cell(w+float(i)*.17,n);bi+=s*(1.-q.x);n*=2.1;s*=.55;}}
 o=vec4(lace,bub,bl,clamp(bi,0.,1.));}`;

// Tileable billow relief for whitewater: rg = slope, b = height, a = streaks and blotches. Slopes come from a texture because
// screen derivatives of a height are constant over 2x2 pixels, which showed as cross-hatching.
export const BILLOW_FS = FOAM_FS.slice(0, FOAM_FS.indexOf('void main()')) + `
float bil(vec2 u){vec2 w=u+.07*vec2(fb(u,5.)-.5,fb(u+.37,5.)-.5);float s=.5,n=6.,b=0.;for(int i=0;i<5;i++){float d=cell(w+float(i)*.17,n).x;b+=s*(1.-d*d*1.35);n=floor(n*2.);s*=.52;}return b;}
void main(){vec2 u=vP*.5+.5,e=vec2(1./512.,0.);float b=bil(u);o=vec4((vec2(bil(u+e)-bil(u-e),bil(u+e.yx)-bil(u-e.yx))/(2.*e.x))*.02+.5,(b-.32)*1.5,fb(vec2(u.x,u.y)+.05*fb(u,7.),9.));}`;

// What a lesser grade leaves out of the light on the water, LEAN: 0 for high, 1 for medium, 2 for low (docs/COST.md). Set when the shader is built, so a grade pays nothing for what it does not show. Only light is
// ever left out: where the water is, and what a board or a body feels of it, is the same in every grade.
// fine(): the smaller of two scales is read once, in plain rows; the larger one over it comes in bent rows, also with one read (BENT, src/hex.js); only the ripples that a board feels keep the full method. COPIES: tiles on squeezed water are drawn out with it, as they are at rest elsewhere.
export const lean = (fs, n) => n ? fs.replace('#version 300 es\n', `#version 300 es\n#define LEAN ${n}\n`) : fs;
export const WATER_FS = `#version 300 es
#define LEAST .10
#ifndef LEAN
#define LEAN 0
#endif
#if LEAN>0
#define BENT
#define fine(s,p,dx,dy,mean) textureGrad(s,p,dx,dy)
#else
#define fine(s,p,dx,dy,mean) hex(s,p,dx,dy,mean)
#endif
#if LEAN>1
#define COPIES(v) vec3(0,1,0)
#define LIGHT COPIES
#else
#define COPIES lightCopies // mixed over a shorter stretch: most pixels read one copy
#define LIGHT lightCopies
#endif
precision highp float;precision highp int;${SWITCH_GLSL}${WIND_GLSL}
in vec3 vPos;in vec3 vN;in vec3 vT;in vec4 vUV;in vec4 vS;in vec4 vK;in vec4 vF;in vec4 vQ;in float vD;in vec3 vL;in vec4 vC;in vec3 vR;in float vE;in float vH;in vec3 vG;out vec4 o;
uniform vec4 uRr;                        // ripple tile: cos and sin of the wind over its size, how far it has slid, steepest slope times size
uniform vec4 uBo[2];                     // boils, as in SURFACE
uniform vec4 uSl,uFr;                    // the heavy lip, see src/slab.js, and its torn edge, src/fringe.js
uniform highp sampler2D uEnv,uWake;uniform sampler2D uDet,uFoam,uBil,uRip;uniform vec3 uEye,uSun,uSunCol,uZen,uHor,uDeep,uScat,uAbs;uniform vec4 uM; // murk swash L wind
${STAND_GLSL}
uniform float uDisc;                     // how much of the sun is seen: 1, less behind a cloud (src/skymap.js), 0 where the sky is closed
uniform vec4 uT;                         // time, haze, debug mode, 1 for Nazare's thick white water
uniform vec4 uB2;                        // z: spill, as in SURFACE
uniform float uGap;                      // gaps (breaks.js)
uniform highp vec4 uDeepX;              // seaward of the line x = X.x + X.y z, or of X.z + X.w z, nobody sees the bottom
uniform float uCurtain;                  // how much the thrown lip is falling water and the face glass (breaks.js)
uniform vec4 uWk;                        // wake patch: x0 z0 1/size on
uniform vec3 uOut;uniform vec4 uThru;    // light on the outside of a landed curtain | what a curtain of usual thickness lets into the tube, glass: how smooth the face is
uniform float uExp;
const float CREST=${f(LM.crest)},TIP=${f(LM.tip)},CAVE=${f(LM.cave)};
${TONE}${FLOOR_GLSL}${HEX_GLSL}
const vec4 HALF=${MEAN.half},FOAM=${MEAN.foam},BIL=${MEAN.billow};
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}${KELP_GLSL}
${RELIEF_FS}// The relief of whitewater at p from above, from the front and from the side, by the shares s: its height, and in g its slopes in space.
#define SIDES(name,read) float name(vec3 p,vec3 x,vec3 y,vec3 s,float k,out vec3 g){float h=0.;g=vec3(0);p*=k;x*=k;y*=k;\\
 if(s.y>0.){vec4 b=read(uBil,p.xz+.3,x.xz,y.xz,BIL);h+=s.y*b.b;g.xz+=s.y*(b.xy-.5);}\\
 if(s.x>0.){vec4 b=read(uBil,p.yz+.6,x.yz,y.yz,BIL);h+=s.x*b.b;g.yz+=s.x*(b.xy-.5);}\\
 if(s.z>0.){vec4 b=read(uBil,p.xy,x.xy,y.xy,BIL);h+=s.z*b.b;g.xy+=s.z*(b.xy-.5);}return h;}
SIDES(sides,hex)
SIDES(sides2,fine)
float lumps(vec3 p,vec3 x,vec3 y,vec3 s,float k,out vec3 g){if(IF_FOAM)return sides2(p,x,y,s,k,g);g=vec3(0);return .52;} // the small ones
vec3 env(vec3 d,float lod){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod-1.).rgb;}  // the map is 512x256; lods are quoted for 1024x512
${SKY_BASE}${HAZE}
// Drifts of kelp: a number of its own for every 5 by 2.7 m, 2 by 1.1 m, .8 by .4 m and, for the blades, .5 by .16 m, smooth between them; the small ones go where a pixel (px, m) is too wide for them. Cut hard out of the tiles of d2 and d3 the bed stood in rows, 5.9 m apart from high up and 1.6 m nearer by. Mean .26
float spot(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);uvec4 h=(uvec4(i.x,i.x+1,i.x,i.x+1)*0x8da6b343u)^(uvec4(i.y,i.y,i.y+1,i.y+1)*0xd8163841u);h=(h^(h>>15))*0x7feb352du;h^=h>>13;h*=0x846ca68bu;vec4 u=vec4(h>>16)/65536.;vec2 a=mix(u.xz,u.yw,f.x);return mix(a.x,a.y,f.y);}
float drifts(vec2 p,float px){float a=ss(.5,.15,px),b=ss(.10,.03,px),v=.08+.16*spot(mat2(.19,-.06,.11,.35)*p+7.3)+.20*spot(mat2(.42,.37,-.18,.80)*p);if(a>0.)v+=.16*a*(spot(mat2(1.2,-.6,.9,2.1)*p+3.1)-.5);if(b>0.)v+=.22*b*(spot(mat2(1.8,-2.6,.8,5.6)*p+5.7)-.5);return v;}
vec3 envUp(vec3 d,float lod){vec3 c=env(d,lod);float w=ss(.80,.975,d.y);if(w>0.)c=mix(c,.25*(c+env(vec3(-d.x,d.y,-d.z),lod)+env(vec3(-d.z,d.y,d.x),lod)+env(vec3(d.z,d.y,-d.x),lod)),w);return c;} // straight up all directions meet in one point, but the blurred map has a colour for each: a hard line down a steep face
void main(){
/*rim*/${FRINGE_FS}/*rim*/ vec3 gx=dFdx(vPos),gy=dFdy(vPos);vec4 qx=dFdx(vQ),qy=dFdy(vQ);vec2 ux=dFdx(vUV.xy),uy=dFdy(vUV.xy); // gradients taken outside the branches below
 vec3 V=uEye-vPos;float dist=length(V);V/=dist;if(gl_FragCoord.w<=0.){V=-V;dist=1e5;}vec3 N=normalize(vN); // w: where one of four samples catches the last of the water, the middle of the pixel is past the horizon and its point behind the eye. Without haze that was a dark line along the sky
 // relief: short steep waves on the crest and face, see src/relief.js. What a pixel cannot show of them is left as roughness (relo)
 vec2 lx=dFdx(vUV.zy),ly=dFdy(vUV.zy);vec4 re=vec4(0);vec3 Nw=N;float relo=0.;if(IF_RELIEF&&vC.x+vC.y>.002){re=relShade(vUV.zy,lx,ly,vC);vec3 g=re.x*vL+re.y*(vec3(0,0,1)-N*N.z);float s0=dot(N,V);N=normalize(N*max(1.+g.y,.2)-g*N.y);if(s0>0.){float s=dot(N,V),k=.3*min(s0,1.);if(s<s0)N=normalize(N+V*(.5*(s+sqrt(s*s+k*k))-s)*ss(s0,s0-.3,s));}relo=(vC.x+vC.y)*ss(.3,4.,max(length(lx),length(ly)));}
 // Winding tells the two sides of the lip apart; billows fold over themselves, so whitewater is always seen from outside. A sliver of the mesh can lie the wrong way round, and was a dark dot: the surface itself has to face away as well.
 bool back=uSl.x<=0.&&gl_FrontFacing&&vK.w<.02&&vS.x>CREST&&vS.x<176.&&vS.z>-1.&&dot(N,V)<.5;{float s=back?-1.:1.;N=normalize(N+V*s*max(0.,.06-s*dot(N,V)));} // a heavy lip has two sides of its own, so nobody sees the back of a sheet there: only single pixels past a fold did, dark dots in a line down the white
 float lk=1./sqrt(uM.z/10.);vec2 uv=vUV.xy;float t=uT.x,pn=ss(.22,.68,.65*vQ.w+.35*vUV.w);
 // slopes ride with the water, so ripples are drawn up the face. d1: the ripples a board feels, on the label (vUV.z) of a wave and on x between waves. d2, d3: finer still, for the light only
 vec2 r2=vec2(uRr.x*vPos.x+uRr.y*uv.y-uRr.z,uRr.x*uv.y-uRr.y*vPos.x),r2x=dFdx(r2),r2y=dFdy(r2);
 vec3 ck=COPIES(vC.w),cl=LIGHT(vC.w);vec4 d1=vec4(0);float kr=ss(.35,.65,vR.z);/* the two kinds of ripples are mixed over a shorter stretch, so that most pixels read one */if(kr>.005)d1+=kr*ripAt(uRip,vUV.zy,lx,ly,ck,HALF);else d1=hexAll(uRip,r2,r2x,r2y,HALF);if(kr>.005&&kr<.995)d1+=(1.-kr)*hexAll(uRip,r2,r2x,r2y,HALF);else if(kr>=.995)d1/=kr;
 vec2 rs1=(d1.xy-.5)*uRr.w;rs1=vec2(uRr.x*rs1.x-uRr.y*rs1.y,uRr.y*rs1.x+uRr.x*rs1.y)*vR.xy;
 float rl=max(uM.z,10.); /* m: by how far off the ripples fade. They are the wind's and as large on small water as on big, so it does not shrink with the wave below that */ vec2 lee=${TILE.size}.*uRr.xy*clamp(abs(uM.w)/6.,.1,1.); /* the way the wind blows. The finest ripples run with it, as fast as such waves do: 1 m/s for .6 m, .4 for .1 (sqrt(g l / 2 pi)); in calm air what is left hardly moves. They crept to the shore at .1 whatever the wind, off the land against it */
 vec4 d2=HALF,d3=HALF;float wd=.0855*lk;vec2 vx=ux,vy=uy;if(uCurtain>0.&&uCurtain<.9&&uT.w<.5&&uScat.b>uScat.g){/* Teahupo'o from the boat: a pixel is .02 m wide and over 1 m deep there. Averaged over all of that the ripples lost their width too, and only long level bands were left */float p=length(ux),q=length(uy);if(p>q)vx*=min(1.,40.*q/p);else vy*=min(1.,40.*p/q);}if(IF_RIPPLES&&max(dot(vx,vx),dot(vy,vy))*wd*wd<1.)d2=evenly(uDet,(uv-lee*t)*wd,vx*wd,vy*wd,HALF,cl,true);float near3=!IF_RIPPLES?0.:.42*ss(.02,.06,exp(-dist/(12.*rl)))*exp(-dist/(12.*rl));if(LEAN>0)near3*=ss(.07,.035,sqrt(max(dot(ux,ux),dot(uy,uy)))*.63*lk);/* a pixel wider than that sees nearly the mean of the tile */if(near3>0.)d3=evenly2(uDet,(uv-.4*lee*t)*.95*lk,ux*.95*lk,uy*.95*lk,HALF,cl,false);
 float far=exp(-dist/(55.*rl)),calm=1.;vec2 rim=vec2(0);for(int i=0;i<2;i++)if(uBo[i].w>0.){vec2 e=(vPos.xz-uBo[i].xy)/uBo[i].z;float r=length(e)+1e-3;if(r>2.8)continue;calm*=1.-.9*exp(-r*r*r);r-=1.25+.12*sin(atan(e.y,e.x)*3.+t*.4);rim+=normalize(e)*exp(-9.*r*r)*sin(11.*r-3.*t)*uBo[i].w;} // water welling up over the reef is slick, with a ring of small waves pushed up around it
 vec4 air=windOn(vPos.xz); // gusts and whitecaps: src/caps.js
 float bed=kelp(vPos.xz),frond=0.;if(bed>0.){float px=max(length(ux),length(uy)),w=.03+.39*min(1.,2.*px),q=.10*d2.b+.30*d1.b+.08*d3.b+drifts(vPos.xz+.5*(d1.xy-.5),px)+.05*bed+.05*sin(.83*vPos.x+2.1*sin(.47*vPos.z))+.05*sin(.61*vPos.z-1.7*sin(.39*vPos.x)-.27*vPos.x);frond=bed*ss(.57-w,.57+w,q);}calm*=1.-.8*bed;air.yzw*=1.-bed; // src/kelp.js: no whitecaps in it, and brown blades lying on the water in drifts; from afar one dull tint
 float seen=IF_RIPPLES?exp(-dist/(10.*rl)):0.; // how far the ripples drawn here stand in for those the light otherwise only gets as a roughness
 float wi=calm*min(.17+.0465*abs(uM.w),.26+.024*abs(uM.w))/* below 4 knots it falls to the half, as the slopes measured on the sea do (Cox and Munk 1954: .003 + .00512 U) */*air.x*mix(1.,.62,ss(.02,.35,vS.w));vec2 sl=rim+calm*rs1+(d2.xy-.5)*(.50*far+.45*seen)*wi,sf=(d3.xy-.5)*near3*4.*wi; // sf: short wavelets, sharp near the eye, chosen by eye in the upright ride: at 1 the water beside the board was large soft smears, like paint
${SLAB_FACE} vec2 wk=vec2(0);float wfoam=0.;
 if(uWk.w>.5){vec2 q=(vUV.zy-uWk.xy)*uWk.z;if(all(greaterThan(q,vec2(.01)))&&all(lessThan(q,vec2(.99)))){vec4 W=texture(uWake,q);float e=1./256.;wk=vec2(texture(uWake,q+vec2(e,0)).x-texture(uWake,q-vec2(e,0)).x,texture(uWake,q+vec2(0,e)).x-texture(uWake,q-vec2(0,e)).x)*uWk.z*128.;wfoam=W.z;}}
 vec3 Tz=normalize(vec3(0,0,1)-N*N.z);vec3 n=normalize(N-(sl.x*relDense(ck)+wk.x)*vT-(sl.y+wk.y)*Tz);/* low over the water every ripple that leans away was turned back to one and the same angle: soft patches a metre wide with nothing in them. So the long ripples are turned back softly and the short ones laid on top */if(near3>0.){float s=dot(n,V)*(back?-1.:1.),k=.3*min(1.,near3*4.);n=normalize(n+V*(back?-1.:1.)*(.5*(s+sqrt(s*s+k*k))-s)-sf.x*relDense(ck)*vT-sf.y*Tz);s=dot(n,V)*(back?-1.:1.);k*=.5;n=normalize(n+V*(back?-1.:1.)*(.5*(s+sqrt(s*s+k*k))-s));}
 float NV=dot(n,V);if(back){n=-n;NV=-NV;}if(NV<.05){n=normalize(n+V*(.05-NV));NV=.05;} // a ripple's far side cannot be seen, and its reflection would come from below: thin dark lines
 // sky interval in the section plane -> direct sun, ambient and what a reflected ray sees
 float lo=vK.y,hi=vK.z,ts=atan(uSun.y,uSun.x),w=.16;float sunv=ss(lo-w,lo+w,ts)*(1.-ss(hi-w,hi+w,ts));sunv*=ss(.08,.75,hi-lo);sunv=mix(sunv,1.,uSun.z*uSun.z*.25); // sun through a narrow gap under the lip is broken up by its torn edge: it fades as the gap closes, or it would end as a bright zigzag line on the dark wall
 float amb=clamp((cos(lo)-cos(hi))*.5,0.,1.);amb=.10+.90*amb;
 vec3 skyA=mix(uHor,uZen,.45)*1.0;
 float NL=dot(n,uSun);
 // ---- body colour
 vec3 bt0=vec3(0);
 float th=max(0.,vK.x+1.5*re.z*vC.z);vec3 trans=exp(-uAbs*th*(1.6+.4*uM.z/10.))*(.24+1.17*d1.b+.35*d2.b)*(1.-.95*roof);
 float vs=max(dot(-V,uSun),0.),vs3=vs*vs*vs;
 // Jaws, Waimea: a lip that has only just let go is a hand long and the wave under it is lit through and from all sides: its shadow is soft in the body of the water. Cut as hard as on a wall it hung under the crest in black scallops
 float young=uCurtain>0.&&uT.w>.5&&vS.x>TIP?1.-ss(.3,1.9,vS.z):0.;vec3 light=skyA*max(amb,.46*young)+uSunCol*max(sunv,.58*young)*(.35+.65*max(NL,0.));
 float up=ss(-.05,.55,vS.w);
 // ---- light in the tube. It comes through the landed curtain: what falls on the outside, less what the water in the sheet takes. Clear water only bends it, so from inside it is dark; torn up with bubbles it spreads it, so it glows.
 vec3 thru=uSl.x>0.?mix(uThru.rgb,vec3(dot(uThru.rgb,vec3(.3,.5,.2))),.75)*.6:uThru.rgb;float cv=0.,roofed=0.;if(vS.x>TIP-1.&&vS.x<186.&&vS.y>-.7){float q=(vS.x-TIP)/(CAVE-TIP),sheet=ss(TIP-1.,TIP+2.,vS.x)*(1.-ss(.74,.98,q));
  roofed=max((1.-ss(.2,.75,amb))*(1.-ss(172.,186.,vS.x)),(1.-ss(CAVE+6.,CAVE+16.,vS.x))*ss(-.1,.1,vS.y)*(1.-ss(2.2,3.,vS.y)))*ss(TIP-1.,TIP+2.,vS.x)*ss(-.7,-.1,vS.y);cv=roofed*ss(-.15,.25,vS.y);light+=thru*cv*(uSl.x>0.?.7:.45);bt0=uOut*(uSl.x>0.?.08:.65)*exp(-uAbs*th*1.7)*sheet*(.05+.95*ss(0.,.8,vS.y+.38-.9*q))*(.72+.5*d2.b);}
 // ---- the bottom: light goes down to it and back up, and is lost exponentially along both ways. What the water itself sends back grows with the same path.
 vec3 bt=vec3(0),deep=vec3(1);float over=ss(CREST-4.,TIP,vS.x)*(1.-ss(CAVE,CAVE+5.,vS.x))*ss(-1.2,0.,vS.z)*(1.-ss(1.5,3.,vS.y)),see=(1.-over)*(1.-.75*up)*(1.-ss(.05,.32,vPos.y/uM.z))*(1.-ss(0.,400.,floorPast(floorMap(vPos.xz)))),depth=vPos.x<max(uDeepX.x+uDeepX.y*vPos.z,uDeepX.z+uDeepX.w*vPos.z)&&vPos.y>-4.?1e3:vPos.y-floorBroad(floorMap(vPos.xz)).x; // seaward of uDeepX nothing of the bottom is seen (src/engine.js), so its map is not read. over: the lip has air under it. A face that stands above still water is dark glass: nobody sees the bottom through it
 if(IF_BED&&see>.02){vec3 K=uAbs+uM.x;float mv=sqrt(1.-(1.-V.y*V.y)*.5625),way=1./mv+1./sqrt(1.-(1.-uSun.y*uSun.y)*.5625);
  if(K.g*depth*way<4.5){/* a hundredth of the light comes back up from there: less is no step of the screen */float lod=log2(max(length(gx.xz),length(gy.xz))+1e-4);vec2 q=vPos.xz-(V.xz*.75/mv-n.xz*.3)*max(depth,0.);vec4 g=floorRead(q,lod); // where the bent line of sight meets the bottom
   depth=max(vPos.y-g.x,.02);vec3 path=exp(-K*depth*way);float bow=(d2.b-.5)*2.+(d1.b-.5)*1.5+(d3.b-.5)*near3*2.8,play=1.+(.9*exp(-4.*bow*bow)+.5*exp(-20.*bow*bow)-.6)*.30*sunv*ss(0.,1.2,depth)*exp(-.22*depth-1.6*max(lod+3.,0.)); // a net of light where the ripples gather it, softer with depth
   bt=floorAlbedo(g,q,lod)*path*light*play*see;deep=1.-path*see;}}
 vec3 body=(uDeep*(.35+light)+uScat*light*(.07+.40*up*(1.-n.y*.6)))*deep;
 if(uSl.x>0.)body+=uScat*vec3(1.6,1.,.72)*skyA*1.4*amb*(1.-.85*sunv)*(.6+.5*d1.b+1.2*ss(.04,.7,vPos.y/uM.z)); // Mavericks: the face lies in its own shadow nearly the whole ride. The water there is full of life and spreads the light of the sky: bottle green to olive, as in photos, not black
 body+=uScat*2.1*trans*(skyA*.42+uSunCol*(.14+.62*vs3))*(.3+.7*ss(.0,.5,vS.w))*mix(1.,mix(.4,1.,ss(-.2,.5,dot(-V,uSun))),1.-ss(.3,.8,vS.z))*(uSl.x>0.?1.-.93*ss(CREST,TIP,vS.x)*ss(-.3,.3,vS.y):1.); // before the throw it needs the sun behind the wave
 body*=(1.-.72*roof)*(1.-.35*shade)*max(0.,1.+streak);body+=bt+bt0;
 body=mix(body,(uScat*1.5+vec3(.05,.07,.07))*light,.42*ss(.05,.8,vF.x)*pn);body=mix(body,vec3(.030,.027,.012)*light*(.6+.8*d3.a),.75*frond);
 // ---- the thrown curtain: pale and clear at the top, falling water in upright streaks further down, white at its torn edge. The face behind it is dark glass. docs/SPIT.md
 float cu=uCurtain>0.?uCurtain*ss(CREST,CREST+12.,vS.x)*(1.-ss(TIP+4.,TIP+12.,vS.x))*ss(-.4,.3,vS.z)*(1.-ss(1.2,2.4,vS.y)):0.,fall=ss(CREST+4.,TIP-2.,vS.x);if(uCurtain>.9&&!gl_FrontFacing&&vS.x>TIP)cu*=1.-.9*ss(TIP,TIP+4.,vS.x+3.*(d1.b-.5))*ss(.1,.35,vS.z)*(1.-ss(.1,.4,vS.y)); // its underside lies in its own shade: dark glass like the face behind it. As pale as the outside it was a flat ribbon along the edge
 if(cu>.004){vec3 g=(uScat*vec3(3.4,2.9,2.5)+.006)*exp(-uAbs*mix(.5,1.8,d2.b))*(.40+.25*fall+.75*ss(.25,.75,.5*d2.b+.5*d1.b))*(skyA*.95+uSunCol*(.34+.5*vs*vs));g=mix(g,vec3(dot(g,vec3(.25,.45,.30))),.42);g/=1.+1.1*max(g.g,g.b);body=mix(body,g,.85*min(1.,1.5*cu));} // a sheet a hand or an arm thick: what comes through it is the light behind, in the colour of the water, stronger towards the sun
 // ---- reflection
 vec3 R=reflect(-V,n);float ro=1.,hides=.9*(1.-ss(8.,25.,dist/uM.z))*ss(-2.6,-1.,vS.z)*ss(.02,.3,lo+3.14159-hi);if(hides>0.){vec3 Rb=reflect(-V,normalize(mix(Nw*(back?-1.:1.),n,mix(.3,.1,ss(0.,.1,vC.x+vC.y)))));float tr=atan(Rb.y,Rb.x);if(tr<-1.5708)tr+=6.28319; // what hides the sky is the wave, not the next ripple, which mirrors the sky itself
 ro=mix(1.,ss(lo-.24,lo+.02,tr)*(1.-ss(hi-.02,hi+.24,tr)),ss(.12,.75,length(Rb.xy))*hides);} // most of the water has nothing over it and skips this. The last of hides: where the whole sky is open nothing hides it, and a ray below the horizon is no hidden one: dark blades with a razor edge lay on the flat water in front of the wave; // only a wave about to throw has a lip that hides anything: without the last factor the crest of a coming swell showed as a dark rope
 float sig=mix(.13,.24,clamp(dist/(28.*rl),0.,1.))+.004*abs(uM.w)*air.x/* a gust roughens the water as so much more wind does */+.35*relo;sig*=1.-.32*seen;vec3 nf=normalize(mix(N*(back?-1.:1.),n,uSl.z>0.?.92:.65+.3*seen)); // ripples that are drawn lean the mirror themselves: counted a second time in sig they left the water near the eye flat, as if painted
 float gz=1.-clamp(dot(nf,V),0.,1.),F=(.02+.98*pow(gz,5.*exp(-2.69*sig))/(1.+22.7*sig*sqrt(sig)))*(1.-.65*min(1.,1.5*cu)); // falling water is drawn out and torn, no mirror: with the sky in it the lip was a grey cloth
 vec3 Re=normalize(R+max(uThru.w,.7)*2.5*sig*gz*gz*nf); // at a glancing look the ripples seen are those leaning to the eye, and they mirror higher, darker sky
 vec3 rs=envUp(vec3(Re.x,abs(Re.y)+.01,Re.z),6.2);/* so blurred that a cloud and the blue beside it run into each other, as the ripples too small to draw would mix them. At 4.7 blue and grey patches with hard edges lay on the flat water, at Rincon most */if(R.y<0.)rs=mix(rs,rs*.5+uDeep,ss(0.,-.45,R.y)); // a ray that goes down meets the next ripple, which mirrors the low sky in its turn: about half as bright. As plain deep water it was a hard green sliver or a turquoise pool with a rim
 ro*=1.-roofed*ss(-.85,.15,R.z*vD);vec3 inner=mix(uScat*(.55*skyA+.5*uSunCol*trans)+uDeep,uDeep+thru*(.10+.12*ss(-.2,.7,R.x)+(uSl.x>0.?.4:.2)*cv),roofed);vec3 refl=mix(inner,rs,ro)*(1.-.62*shade)*(1.-.6*roof)*max(0.,1.+streak);
 vec3 H=normalize(uSun+V);float wall=ss(.06,.4,sqrt(max(0.,1.-Nw.y*Nw.y)))*(1.-ss(3.,6.,vS.z)),ms=.003+.0026*uM.w*air.x,glitter=near3>0.?1.-ss(1.,6.,max(length(ux),length(uy))*1.9*lk*512.):0.,rough=sqrt(2.*ms*(1.-.85*glitter))+.3*relo,a2=rough*rough;vec3 ng=normalize(n-glitter*sqrt(ms)*4.*((d3.x-.5)*vT+(d3.y-.5)*Tz));float nh=max(dot(ng,H),.05);nh*=nh;float spec=exp((nh-1.)/(nh*a2))/(3.14159*a2*nh*nh)*.25*(.02+.98*pow(1.-max(dot(V,H),0.),5.))*max(NL,0.)*sunv;
 float spark=0.;if(spec>.004&&glitter<1.){vec2 z=exp2(ceil(log2(max(vec2(length(vec2(ux.x,uy.x)),length(vec2(ux.y,uy.y)))*1.2,.01))));uvec2 q=uvec2(ivec2(floor(uv/z)))*uvec2(1597334677u,3812015801u);float h=float((q.x^q.y)*1597334677u>>8)/16777216.;vec2 o=(fract(uv/z)-.5)*z;float J=ux.x*uy.y-uy.x*ux.y;o=vec2(uy.y*o.x-uy.x*o.y,ux.x*o.y-ux.y*o.x)/(abs(J)<1e-9?1e-9:J);spark=(.35+.8*fract(h*53.))*step(1.-min(.4,3.*spec*spec),fract(h+t*(.5+2.*fract(h*97.))))*ss(1.,.3,length(o))*ss(.0,.22,spec);} // o: how far this pixel is from the middle of the patch, in pixels: seen at a slant a patch is long and thin, and a spark that filled it was a white dash
  // too far off to draw the ripples: each patch of water about a pixel wide holds one that mirrors the sun or none, by chance, and the more often the nearer to the middle of the band. The mean of them all, drawn instead, was a cream blur over the whole wave
 bool blue=uCurtain>0.&&uCurtain<.9&&uScat.b>uScat.g;/* clear blue water: at the Wedge it is green with sand, and a blue tube there was wrong */float in3=0.;if(blue&&amb<.7&&dist<110.){in3=1.-ss(.22,.70,amb);refl*=mix(vec3(1),vec3(.30,.80,1.02),in3*(1.-ss(60.,110.,dist)));in3*=1.-ss(14.,34.,dist);body+=in3*(1.-ss(.01,.07,body.b))*vec3(.0026,.036,.058)*(.30+.80*d1.b+.60*d2.b);} // Teahupo'o from inside: light comes through a whole wave of clear water, so the wall is deep blue and not black. From the boat the tube is a black slot, as in the films
 if(blue){float low=(1.-ss(.06,.22,V.y))*ss(12.,40.,dist),flat2=uT.w>.5?0.:low*ss(.96,.995,Nw.y),e3=0.;/* on the flat water in front of the wave the same long ripples were a blind of level stripes: there it is short chop of three sizes, less dark. Not at Jaws and Waimea: it cost a sixth of the frame there */if(flat2>0.)e3=textureGrad(uDet,(uv+vec2(0,.12*t))*.35*lk,vx*.35*lk,vy*.35*lk).b-.5;if(low>0.)F*=1.-low*(1.-(1.-.45*ss(.04,.22,vPos.y/uM.z))*mix(mix(.08,.2,flat2),1.,ss(.25,.78,.5+mix(.5,.75,flat2)*(d2.b-.5)+.5*flat2*e3+mix(.5,.1,flat2)*(d1.b-.5)+mix(1.2,.4,flat2)*dot(sl,vec2(dot(V,vT),V.z)))));} // Teahupo'o from the boat: the sides of the ripples that lean to the eye mirror little sky and show the dark water: short dark chop, and a shoulder dark up to its crest. Under one even mirror all of it was pale blue
 spark*=1.-glitter;float glint=clamp(spec*3.-.4,0.,1.3);if(spark>0.||glint*glitter>0.){float s=sunny(vPos);spark*=s;glint*=s;} // src/stand.js: where he keeps the sun off, nothing sparks
 F*=(1.-.3*frond)*(1.-(uSl.z>0.?.5:.8)*wall);vec3 c=mix(body,refl,F)+uSunCol*(mix(min(spec*.3,.15),glint,glitter)+spark)*(1.-.5*wall)*uDisc; // wall: how steep the wave is here, its ripples left out. Not on what is left of a wave long broken. Seen along the reef such a face shows its own next ripples more than the sky, in every film it is dark glass: median 38 to 75 of 255 while the sky stands at 200 (chosen by eye against those). // ms: how much the ripples lean, as a mean square, by the wind in knots (Cox and Munk 1954: .003 + .0051 per m/s). Where d3 shows them (glitter) they lean ng and the glint breaks into sparks; where it cannot they are the sparks above. The slopes are spread as in a bell curve: a glint with long tails (GGX) reached over all of the face
 // ---- foam
 float nigh=1.-ss(4.,20.,dist),fk=lk*.055,fl=.055*mix(lk,1.,.75),face=ss(CREST-2.,TIP+6.,vS.x)*(1.-ss(150.,190.,vS.x))*ss(-3.,-.6,vS.z);vec4 f1=vec4(0),f2=f1,f3=f1; // turned off the axes of the wave and warped by the slow noise, or the tile repeats in rows
 vec2 fc1=mat2(.84,.54,-.54,.84)*uv*fl+.02*(d2.xy-.5)+uM.z*vec2(.029*vQ.w,.017*vUV.w),fx=dFdx(fc1),fy=dFdy(fc1);
 float tear=IF_RELIEF&&vC.x+vC.y>.002?spillAt(vUV.zy+2.4*(d2.xy-.5)+.8*(d3.xy-.5)):0.; // lumps that spill: src/relief.js
 float shore=uM.y*ss(.75,.05,depth+.22*sin(t*.9+7.*d2.b+.13*vPos.z))*ss(-.6,.1,depth+.5);float most=vF.x*(1.06+.3*uT.w)*mix(.16,1.12,pn);bool some=LEAN>0?most>LEAST:vF.x>.004,foamy=some||vH>.01||vF.y>.021||vE>0.||wfoam>0.||shore>.004||air.y>.03||air.z>.03||tear>.03||cu>.004||vK.w>.02; // vK.w: broken water itself, or the same white turned grey along a line where the old foam under it runs out. Also: water washing round rocks and up the sand
 if(foamy||(LEAN<1&&face>0.&&(vF.x>0.||uT.w>.5))){f1=hex(uFoam,fc1,fx,fy,FOAM);}else if(face>0.)f1=FOAM;
 bool rest=foamy;if(LEAN>0&&foamy&&!(vH>.01||vF.y>.021||vE>0.||wfoam>0.||shore>.004||air.y>.03||air.z>.03||tear>.03||cu>.004||vK.w>.02)){float D=clamp(vF.x*(.9+.25*uT.w)*(.62+.55*f1.b)*mix(.16,1.12,pn),0.,1.);rest=face>0.&&uT.w>.5&&uB2.y>0./* the streams on those faces have them in them */||f1.r*.72+f1.b*.34+.08+.12>1.02-D-.05*nigh*(1.-face)-(uCurtain>0.&&uT.w<.5||uSl.x>0.?.32:uB2.z>0.?.2:0.);} // old foam alone: where even the whitest of the two finer foams could not bring any out they are not read. 1.02-D: where foam begins, below
 if(!IF_FOAM){f2=FOAM;f3=FOAM;}else{if(rest)f2=fine(uFoam,uv.yx*fl*2.7+.4,ux.yx*fl*2.7,uy.yx*fl*2.7,FOAM);
 if(rest||face>0.&&uT.w>.5){bool roll=uCurtain>0.&&uT.w<.5&&vK.w>.02&&dist<1.6*uM.z;float o=mix(1.,-.7,ss(138.,150.,vS.x)),run=uCurtain>.9?0.:1.72*sqrt(9.81*uM.z)*t;/* Pipeline: the wall of broken water beside the eye is steep, and read from above its bubbles were long smears down it: read along its slope they are bubbles. It does not run there: against the other foam it would shimmer */f3=roll?textureGrad(uFoam,vec2(vQ.y-o*vPos.y-run,uv.y)*fl*9.,vec2(qx.y-o*gx.y,ux.y)*fl*9.,vec2(qy.y-o*gy.y,uy.y)*fl*9.):textureGrad(uFoam,uv*fl*9.,ux*fl*9.,uy*fl*9.);}}
 float lace=clamp(f1.r*.72+f2.r*.34*f1.b+.08*f3.g,0.,1.);float D=max(clamp(vF.x*(.9+.25*uT.w)*(.62+.55*f1.b)*mix(.16,1.12,pn),0.,1.),shore*(.45+.5*f1.b)),lay=nigh*(1.-face),tn=.05*lay;air.yzw*=(1.-.9*ss(-4.,-1.5,vS.z)*vR.z*ss(CREST-10.,CREST,vS.x))*ss(.8,2.5,depth); // none on a face about to throw, or in the shallows
 // near the eye (whole at 4 m, gone at 20) old foam is a net: the finest foam opens thin foam to threads with water between and leaves closed foam white, so there is as much of it from near as from far. Cut to white or water it was cut paper. sz: not where its cells are smaller than a pixel. lay: not on the face, where the picture is drawn out
 /* wide: Teahupo'o and Pipeline from afar: old foam thins out to its edge and has film between the threads. Cut to white or water it was cut paper */float wide=uCurtain>0.&&uT.w<.5?.32*(1.-lay)*(1.-face)*(1.-ss(uCurtain<.9?1.6:.9,uCurtain<.9?3.:1.5,vF.x)):uSl.x>0.||uB2.z>0./* a spilling wave: Rincon, Steamer Lane */?.32*(1.-lay)*(1.-face)*(1.-ss(1.,2.,vF.x)):0.,foam=ss(1.02-D-tn-wide*(uB2.z>0.?.6:1.),1.30-D*.85+tn+wide,lace+.12);if(wide>0.&&uCurtain>0.)foam*=mix(1.,mix(.25,1.,ss(uCurtain<.9?.45:.25,uCurtain<.9?1.75:1.15,vF.x*(.7+.6*f1.b)+(uCurtain<.9?1.8:.7)*(lace-.55)+(uCurtain<.9?.5*(pn-.5):0.))),wide/.32);if(lay>0.){float sz=1.-ss(.012,.05,length(fwidth(uv))*fl*9.),fr=mix(.42,f3.r,sz),nt=.60*fr+.40*f2.r;foam*=mix(1.,.55+.85*ss(.14,.68,nt),lay*(1.-.55*ss(.75,1.,foam)));foam=min(foam,1.);}foam*=ss(0.,.12,D)*(LEAN>0?max(ss(LEAST,.17,most),ss(.004,.05,shore)):1.)*(uCurtain<.9?1.:max(mix(.5,1.,ss(.15,.65,vF.x)),ss(.004,.05,shore)));/* old foam is thin: water shows through it. The line before: gone before the reads stop at LEAST: cut off there, whole white patches vanished within four frames */
 if(uSl.x>0.&&foam>.004){float b=.5+.27*sin(.17*uv.y+2.2*sin(.067*uv.x+1.3)+2.4*(pn-.5))+.23*sin(.11*uv.x-.09*uv.y+1.9*sin(.046*uv.y)+3.*(f1.b-.5));foam*=mix(.15+1.00*ss(.40,.72,b),1.,ss(1.,2.,vF.x));} // Mavericks: old foam drifts in fields some 40 m wide with open water between, and has a film between its threads (wide). Strewn evenly and cut to white or water it was crumbs of paper
 if(vF.y>.021){vec2 q=vUV.yx/uM.z,ex=ux.yx/uM.z,ey=uy.yx/uM.z;const vec2 a=vec2(.7,.30),b=vec2(2.1,.75); // the lip: torn foam stretched along the throw
  if(uSl.x<=0.&&vF.y<1.12)foam=max(foam,.95*ss(0.,.34,min(vF.y,1.)*.82-1.+hex(uFoam,q*a+.1,ex*a,ey*a,FOAM).a*.55+hex(uFoam,q*b+.4,ex*b,ey*b,FOAM).r*.55+(f3.r-.3)*.35));
  if(vF.y>.9){const vec2 e=vec2(3.1,.42),g=vec2(1.15,.24);q+=vec2(.03,.10)*(d2.xy-.5)+vec2(.03,.08)*(d1.xy-.5);float w=clamp((vF.y-1.)*2.5,0.,1.),s=hex(uFoam,q*e+.7,ex*e,ey*e,FOAM).a*.55+hex(uFoam,q*g+.4,ex*g,ey*g,FOAM).a*.55;foam=mix(foam,mix(mix(.12,.36,w),.97,ss(.36,.90,s*1.55+w*.50-.58+.62*(f2.r*.35+f3.r*.65-.36)+.12*(f3.g-.5))),ss(.95,1.12,vF.y));}} // Nazare's curtain: white at the top and along the torn edge, in between dark water shows through broken streaks. As one veil with streaks 40 to 1 it was a pleated cloth. The fine foam breaks them up; and bent far (q) they were marbled paper to one who looks down on them
 if(cu>.004){vec2 q=vUV.yx/uM.z+vec2(.22,.6)*(d2.xy-.5)+vec2(.14,.3)*(d1.xy-.5),ex=ux.yx/uM.z,ey=uy.yx/uM.z;const vec2 a=vec2(.50,.21),b=vec2(1.35,.52),d=vec2(4.1,1.8);float bunch=ss(.25,.8,f1.b);float s=hex(uFoam,q*a+.3,ex*a,ey*a,FOAM).a*.50+hex(uFoam,q*b+.7,ex*b,ey*b,FOAM).a*.55+textureGrad(uFoam,q*d,ex*d,ey*d).a*.35-.80;
  foam=max(foam,cu*(.06*(1.-fall)+.52*ss(-.30,.60,s)*ss(-.2,.35,fall)*(.15+1.1*bunch)+.62*(.35+.65*bunch)*ss(.30-.62*fall*fall,1.25-.55*fall*fall,s+.38*fall)));}
${SLAB_LIP}${CURTAIN_LIP}
 if(uT.w>.5&&uB2.y<0.&&vF.y>.9){float on=ss(.9,1.12,vF.y)*(in2?1.-ss(.0,.3,veil+undr):1.);if(on>.01){float A=vPos.y-vPos.x;vec2 p=vec2(vPos.z,A+t*21.)*.055+.04*(d2.xy-.5),p2=vec2(vPos.z,A+t*26.)*.17+.3+.06*(d1.xy-.5);
  vec3 a=hex(uBil,p,dFdx(p),dFdy(p),BIL).xyz,b=texture(uBil,p2).xyz;float h=a.z*.62+b.z*.38,w=on*ss(.30,.80,.10+.75*ss(-.1,1.0,vS.z)+1.7*(h-.42)+1.6*(f1.b-.55)+.45*(f3.r*.6+f2.r*.4-.42));
  float hang=on*(1.-ss(-.25,.10,vS.y))*(1.-0.55*ss(CREST+10.,TIP-2.,vS.x+8.*(f1.b-.5)))*(1.-ss(.0,.45,vE))*ss(.05,.35,vS.z+.25*(f1.b-.5));if(hang>.01){vec2 k=vec2(vPos.z*.21,(A+t*21.)*.034)+.05*(d2.xy-.5);vec2 k2=k*vec2(3.7,2.1)+.4;float m=.5*textureGrad(uFoam,k,dFdx(k),dFdy(k)).r+.5*textureGrad(uFoam,k2,dFdx(k2),dFdy(k2)).r,o=hang*0.85*ss(0.44,0.8,.62*(1.-m)+.45*(1.-f1.b)+.15*(.5-h)+.16*(.5-(f3.r*.6+f2.r*.4)));w*=1.-o;foam*=1.-.85*o;vec3 g=(uScat*vec3(3.4,2.9,2.5)+.006)*(skyA*.95+uSunCol*.45);g=mix(g,vec3(dot(g,vec3(.25,.45,.30))),.45)*(.7+.6*d2.b);c=mix(c,g/(1.+1.1*max(g.g,g.b)),o);}
  foam=mix(foam,.97,w);mass=max(mass,w);deepen=mix(deepen,1.-ss(.26,.62,.55*a.z+.45*b.z+.35*(f3.r*.6+f2.r*.4-.42)),w);float by=exp(-dist/25.);lb=mix(lb,vec3(mix(1.,.30,by)*((a.xy-.5)*3.4+(b.xy-.5)*2.7)*vec2(1,-1),ss(.10,.66,h+.9*by*(f3.r*.6+f2.r*.4-.42))),w);}} // Nazare: the lip comes down like an avalanche: clods and powder in two layers that roll over each other, in tongues that start near the crest and close further down. Laid in space, not along the sheet, which draws out as it falls: there they were combed, and it was a cloth sliding down. hang: while it falls the sheet is thin between its white streaks and green with the light behind it; it closes as it lands. White all over it was a wall of plaster
 if(uCurtain>0.&&vS.z<.1&&vS.z>-1.8&&vS.y<1.2){float e=(vS.x-CREST-2.-14.*(d2.x-.5))/3.,gap=ss(.05,.7,sin(.083*uv.y+1.6*sin(.031*uv.y))+1.6*(d1.b-.5)); // the crest before it throws: threads as thin as a rope where the bend first breaks the skin, in stretches of 10 to 30 m with none between, and gone once the lip leaves. As a band of patches it was a zip from above, and white smears two boards wide for him who rides on it
  foam=max(foam,exp(-e*e)*gap*ss(-1.8,-.7,vS.z)*(1.-ss(-.3,.1,vS.z))*mix(.10,.55*(1.-ss(.008,.03,abs(d2.b-.5))),far));}
 if(vE>.0)foam=max(foam,mix(.80,.98,f2.a)*ss(.0,.3,vE+.9*(f2.a-.5))*ss(-.02,.12,vS.z)); // what is torn off is white
 foam=max(foam,ss(.25,.8,wfoam*(.5+f2.r)));if(air.y+air.z>.03){float th=1.-.72*air.y,far=ss(120.,600.,dist);foam=max(foam,max(mix(ss(th-.14,th+.26,lace)*ss(0.,.12,air.y)*mix(.34,.80,air.y*air.y),air.y*.55,far),mix(ss(.35,.80,air.z*1.1+.9*(lace-.55)),air.z*.8,far)));}if(tear>.03){float th=1.05-1.15*tear;foam=max(foam,.97*ss(th-.1,th+.22,.45*f1.r+.4*f2.r+.3*f3.r));}foam=max(foam,air.w);
 float win=1.;if(uT.w>.5&&vH>.01){win=ss(.31,.72,.50*vQ.w+.22*vUV.w+.28*f1.b);win=mix(win,1.,.8*face);foam*=mix(1.,.18+.82*win,(1.-ss(.45,.85,vF.x))*ss(.01,.35,vH)*(1.-ss(.3,.9,vF.y)));} // Nazare: the old foam lies in long ridges with dark open water between them, not as one even net of flakes
 float grey=0.;if(vH>.01){grey=ss(.42-.6*vH,1.05-.6*vH,.40*f1.b+.35*pn+.25*f2.b)*ss(0.,.3,vH)*(1.-.7*face);foam=max(foam,grey*mix(.10,1.,win)*(.24+.50*ss(.15,.80,f2.r*.7+f1.r*.5)+.20*f3.r));} // the grey skin of old foam, with dark windows in it
 // old foam on the face, carried by the water
 vec2 sc=vec2(uv.x*fk*.22+.1*d2.x,uv.y*fk*.83+.12*d2.b),sx=dFdx(sc),sy=dFdy(sc);
 if(IF_FOAM&&face>0.&&uThru.w>.5){vec2 e=vec2(fk*.17,fk*9.),q=uv*e+vec2(.3,.03)*(d2.xy-.5);float l=LEAN>0?FOAM.a:hex(uFoam,q,ux*e,uy*e,FOAM).a/* medium and low: the mean of the lines, without a read */,cut=ss(.36,.62,.55*d2.b+.45*d1.b);c*=1.-face*far*(1.+.6*in3)*(.20*cut*ss(.35,.80,l)-.16*(1.-cut)*ss(.45,.9,l));foam=max(foam,(.02+.22*D+.08*vF.w)*face*cut*ss(.70,1.05,l+.25*D));} // smooth water: fine lines drawn up from the trough, a metre or two long, most of them dark. Read from a tile stretched 48 to 1 they were straight pale rails from the trough to the lip
 else if(IF_FOAM&&face>0.){float A;if(uT.w>.5&&uB2.y>0.){vec2 e=vec2(.45,1.7),q=sc*e+.03*(d1.xy-.5);float up=ss(.04,.50,vS.w),m,k=(1.-up)*fk*1.41,h=.6*uv.x+1.5*sin(.23*uv.x+.13*uv.y)+.31*uv.y;q.y+=k*(.9*sin(h)+.45*sin(2.3*h+uv.y));vec2 g=vec2(0,k*(.9*cos(h)+1.03*cos(2.3*h+uv.y))*(.6+.35*cos(.23*uv.x+.13*uv.y)));vec4 M=hex(uFoam,q,sx*e+g*ux.x,sy*e+g*uy.x,FOAM);m=M.b;float cut=ss(.38,.70,.62*pn+.38*d1.b);A=(.34*(1.-.9*up)*cut*ss(.38+.12*up,.72,m)+(.30*D+.10*vF.w)*mix(.25,1.25,ss(.36,.64,m)))*ss(.36,.84,M.r*.50+f3.r*.24+f2.r*.12+.22*m)*(.42+.95*f3.r);} /* Jaws and Waimea. h: at the foot the streams wander. Drawn out dead straight, they ended on the flat water along a ruled line. No feathers have fallen on these faces: streams drawn up the face, fewer towards the crest, open water between. As one even lace from foot to crest it was camouflage cloth and hid the height. The lace is the drawn-out one of these streams (M), the fine one only its bubbles: alone that was an even net */ else if(uT.w>.5){float s1=hex(uFoam,sc*1.7,sx*1.7,sy*1.7,FOAM).r;A=(.12+.30*D+.10*vF.w+.35*vH)*ss(.40,.80,s1*(.6+.7*d2.b)+.30*D+.25*vH+.35*(f3.r-.3))*(.4+1.1*f3.r)*mix(.05,1.3,ss(.35,.72,pn));}else A=(.12+.40*D+.10*vF.w)*faceFoam(uv,ux,uy,fk,cl,d2.b,D);if(!rest&&uT.w<.5&&(foamy||dist<20.)&&A>.004)f3=textureGrad(uFoam,uv*fl*9.,ux*fl*9.,uy*fl*9.);if(foamy&&!rest&&A>.004)f2=fine(uFoam,uv.yx*fl*2.7+.4,ux.yx*fl*2.7,uy.yx*fl*2.7,FOAM);foam=max(foam,A*face*(1.-.85*uCurtain));}
 if(uT.w>.5&&uB2.y<0.&&foam>.004){if(LEAN>0&&!foamy)f1=hex(uFoam,fc1,fx,fy,FOAM);float q=(1.-ss(.02,.3,vF.y))*(1.-ss(-.3,.1,vS.y)),b=.5+.27*sin(.21*uv.y+2.2*sin(.083*uv.x+1.3)+2.4*(pn-.5))+.23*sin(.13*uv.x-.11*uv.y+1.9*sin(.057*uv.y)+3.*(f1.b-.5)); foam*=mix(1.,.24+.94*ss(.32,.68,b),q);} // Nazare: old foam before the wave lies in fields some 30 m wide with open water between. Alike everywhere it was a pale net drawn over the face
 // Whitewater: one read per scale in the roller frame, one in still water, and both only where they meet.
 float flat0=0.; // Nazare, Teahupo'o and Pipeline: what lies flat before the lip as it lands: torn splash, lace and water between, in the shade of the lip. Closed and in full light it was a loose white plate
 float body2=vK.w;if(uGap>0.&&body2>.02){float q=vUV.y+.35*vPos.x,g=.5+.27*sin(.11*q+2.4*sin(.037*q+1.))+.16*sin(.23*vUV.y-.06*vPos.x+2.6*sin(.051*q)),h=ss(.40,.66,g+.8*(f1.b-.5)+.3*(f2.r-.4))*ss(5.,9.,vS.z)*ss(3.,9.,dist/uM.z);foam=max(foam,body2*h*(.07+.55*ss(.38,.80,f2.r*.6+f3.r*.5)));body2*=1.-uGap*h;} // old broken water is not one even band: it lies in pieces some 20 to 60 m long, worn to lace and open water between. Close to the eye the wall stays whole: there the thin places were flat dark spots
 float hgt=0.,thick=0.,crag=1.,b1=0.,b2=0.;vec3 G1=vec3(0),G2=G1,Gw=G1;
 float mouth=uSl.x>0.?ss(TIP+20.,TIP+28.,vS.x)*(1.-ss(142.,152.,vS.x))*ss(-.1,.02,vS.y)*(1.-ss(2.4,3.2,vS.y)):uT.w<.5?0.:ss(CAVE-3.,CAVE+3.,vS.x)*(1.-(uB2.y<0.?ss(142.,152.,vS.x):ss(138.,143.,vS.x)))*ss(-.1,.02,vS.y)*(1.-ss(.6,1.4,vS.y))*(1.-ss(.45,.85,amb)); // Nazare: where the lip has just landed, seen through the tube: white water bursting up, torn at its near edge, in the shade of the roof. As one full patch it was a pale leaf in the tube
 if(mouth>0.&&uT.w>.5)body2*=mix(1.,ss(.50,.88,.45*f2.b+.40*f2.a+.25*f3.r+.45*vS.y),mouth);
 if(body2>.02){float ka=fk*(uB2.y<0.&&uT.w>.5?.7:1.5),kc=ka*(uB2.y<0.&&uT.w>.5?4.:2.9),run=.5*sqrt(9.81*uM.z)*t;vec3 s=abs(normalize(vG)),s2=s*s;s*=s2*s2;s=max(s/(s.x+s.y+s.z)-(LEAN>0?.2:.08),0.);s/=s.x+s.y+s.z; // read from the three sides, or steep lumps would draw the tile out into streaks. The water runs forward with the wave (.72 sqrt(gL)) and .5 sqrt(gL) faster, and down the front at that
  if(vQ.z>.02){vec3 p=vec3(vQ.y-2.44*run,vPos.y+run,uv.y),x=vec3(qx.y,gx.y,ux.y),y=vec3(qy.y,gy.y,uy.y);b1=vQ.z*sides(p,x,y,s,ka,G1);b2=vQ.z*lumps(p+3.,x,y,s,kc,G2);G1*=vQ.z;G2*=vQ.z;}
  if(vQ.z<.98){vec3 p=vec3(vQ.y,vPos.y,uv.y),x=vec3(qx.y,gx.y,ux.y),y=vec3(qy.y,gy.y,uy.y),a,b;b1+=(1.-vQ.z)*sides(p+5.,x,y,s,ka,a);b2+=(1.-vQ.z)*lumps(p+9.,x,y,s,kc,b);G1+=(1.-vQ.z)*a;G2+=(1.-vQ.z)*b;}
  crag=(.45+.55*ss(.16,.66,b1))*(.35+.65*ss(.12,.62,b2));if(uB2.z>0.){float grain=.62*f3.r+.38*f2.r;crag=mix(crag*ss(-.1,1.,crag),mix(.50,1.,ss(.22,.68,.55*b1+.25*b2+.35*(vF.z-.4)))*(.72+.36*ss(.12,.62,grain)),uB2.z);body2-=.09*(1.-ss(TIP,TIP+2.,vS.x))*(1.-ss(.3,1.,vS.y));float up=ss(TIP-1.,CREST-2.,vS.x),q=.55*f1.b+.25*b1+.20*f2.r,air=1.-ss(-1.,-.25,vS.y);body2-=uB2.z*(1.-ss(TIP,TIP+2.,vS.x))*air*(.55+1.6*up)*ss(.64,.36,q-.12*up);} // a wave that spills: its lip is a heap of lumps, not a sheet: deeper hollows, a broken edge. up: 0 at the tip of the lip, 1 at its crest: in the air it is white at the tip first and tears towards the crest. White all over at once, it was a ribbon with two ruled edges from above
  if(uCurtain>.9)body2*=1.-.34*ss(CAVE,CAVE+12.,vS.x)*ss(.2,.9,vS.y)*(1.-ss(1.8,3.2,vS.y))*ss(.55,.2,b1); // where the lip has just landed the deepest hollows are open water: as one closed skin it was a smooth white tongue before the bank
  if(uT.w>.5||uCurtain>0.){flat0=(1.-ss(uCurtain>.9?0.:.03,uCurtain>.9?.06:.14,vS.w))*ss(CAVE-1.,CAVE+2.,vS.x)*(uT.w>.5?(1.-ss(.35,.80,vS.y))*ss(.70,.95,abs(N.y)):uCurtain>.9?1.-ss(.35,1.1,vS.y):1.-ss(1.2,3.,vS.y));body2*=1.-flat0*((uT.w>.5?.14:.24)+.24*ss(.66,.28,.5*f1.b+.3*b1+.2*f2.r));if(uT.w>.5)body2-=1.1*mouth*(1.-ss(.02,.45,vS.y+.3*(f2.r-.4)));if(uT.w>.5&&uB2.y<0.)body2-=flat0*(.22+.95*ss(.70,.34,.5*f1.b+.3*f2.r+.2*f3.r))*(1.-ss(.08,.32,vS.y));if(uCurtain>.9)body2-=flat0*(.10+.55*ss(.62,.30,.4*f1.b+.35*f2.r+.25*f3.r));}
  // Nazare: only where it does lie flat: on the foot of the standing wall it was dark holes. And no white in the tube (mouth) before the lip is down: it was a hard grey patch. Pipeline: seen from a step away, so torn with the fine foam too, and not lumpy: it was a smooth slab with a ruled edge. Nazare: the foot that runs ahead under the splash is torn too, just after the landing: it was a smooth white tongue with a ruled edge, and later the tears were a dark wedge
  if(uSl.x>0.&&vS.x>CREST-8.&&vS.x<TIP&&vS.z>0.)body2=clamp(body2+4.*body2*max(0.,1.-body2)*(1.8*(f1.b-.5)+1.2*(f2.a-.5))*(1.-ss(TIP-8.,TIP,vS.x))*(1.-ss(.35,.65,vS.y)),0.,1.); // Mavericks: over the crest of the landed lip the broken water begins within a step or two, and seen along the wave it was a white fin with a clean outline. There it runs out in tongues
  if(uCurtain>.9&&flat0>0.){b1=mix(b1,f1.b,flat0);b2=mix(b2,f2.r,flat0);G1*=1.-.6*flat0;}hgt=clamp((vF.z*.36+b1*.40+b2*.24-.28)*2.,0.,1.);thick=ss(1.02-body2*1.35-.16*flat0,1.28-body2*1.35+.16*flat0,hgt);Gw=G1+.45*G2;G1=(G1*ka+G2*kc*.40)*50.;}
 if(veil>0.){float w=ss(.2,.8,f1.b);vec3 g=(uScat*vec3(3.6,2.6,2.4)+.008)*exp(-uAbs*(.4+1.6*w))*(skyA*.75+uSunCol*(.35+1.1*vs*vs))*(.72+.5*d2.b);float go=ss(-.15,.40,vS.z);g=mix(g,vec3(.93,1.07,.88)*dot(g,vec3(.25,.45,.30)),.70*go)*(1.-.60*go)*(1.-.75*undr);c=mix(c,g+refl*F*.5,.85*veil);}
 if(IF_FOAM&&(foamy||face>0.&&dist<20.)&&foam>.004){float by=(foamy?exp(-dist/max(.4*uM.z,4.)):nigh)*(1.-ss(.02,.2,vF.y));/* Teahupo'o and Pipeline: the larger foams decide where the holes are wide and where it is closed: by the finest alone they were dark blots of one size, a hide */foam*=mix(1.,(uCurtain>0.&&uT.w<.5?.18+.82*ss(.02,.72,f3.r*.80+.45*(d3.b-.5)+.70*(f2.r-.55)+.35*(f1.r-.6)):.22+.78*ss(.10,.50,f3.r+.45*(d3.b-.5)))*(.80+.30*f3.g),by);} // foam lying on the water is a net of bubbles: a few steps from the eye its holes are wide enough to see, and without them a patch is a white sheet
 if(uB2.z>0.&&body2>.02)foam=max(foam,uB2.z*ss(.10,.55,body2)*(1.-ss(CAVE-3.,CAVE,vS.x))*(.42+.55*ss(.15,.6,f2.r*.6+f3.r*.5))); // where the white of a spilling wave wears thin it goes to lace, not to a dark hole with a clean edge
 if(flat0>0.)foam=max(foam,flat0*ss(.05,.4,vK.w)*(.40+.30*ss(.05,.75,f2.r*.55+f3.r*.35+.3*f1.b-.05)));
 if(flat0>0.&&uCurtain>.9)foam*=1.-.75*flat0*exp(-dist/(.5*uM.z))*ss(.55,.25,.5*f3.r+.5*f2.r);
 float close=uCurtain>0.&&uT.w<.5?body2*exp(-dist/(.45*uM.z))*(1.-ss(.02,.2,vF.y)):0.,web=close<.01?1.:uCurtain>.9?ss(.08,.52,f3.r*.62+f2.r*.30+.30*(f1.b-.4)):ss(.02,.60,f3.r*.62+.10*f3.g+.10+.60*(b2-.5)+.30*(b1-.5));thick*=1.-(uCurtain>.9?.75:.55)*close*(1.-web); // Pipeline: the bank a step or two from the eye: the broad noise has nothing left to show there, and it was a smooth pale slab. The fine net of bubbles has, with water between. Not at Waimea and Jaws: on their thick waves its meshes were the spots of a hide
float drawn=0.,heap=1.;if(IF_FOAM&&uCurtain>.9&&foam>.02&&vS.y>.1){drawn=ss(1.1,.4,length(vT))*ss(.1,.6,vS.y);if(drawn>.01){vec2 q=vec2(vPos.z,vPos.x-.8*vPos.y)*1.9/uM.z+.05*(d2.xy-.5);vec2 qx=dFdx(q),qy=dFdy(q);vec4 m=textureGrad(uFoam,q,qx,qy);float by=exp(-dist/(.45*uM.z));heap=.55*m.b+.45*m.r;if(by>.05){vec2 k=vec2(vPos.z,vPos.x-.8*vPos.y)*6.1/uM.z;vec4 n=textureGrad(uFoam,k,dFdx(k),dFdy(k));heap=mix(heap,.30*heap+.45*n.r+.25*n.b,min(1.,1.6*by));}foam=mix(foam,mix(ss(0.,.45,foam+.08)*ss(.02,.22,foam)*.88,foam,.15)*mix(.45,1.,ss(.15,.85,m.b*.6+m.r*.5)),drawn);}} // Pipeline: where the water is drawn out behind the lip its lace was drawn out with it, to ruled bent stripes. There it breaks up by a second lace that is not carried along, but never to bare water: scraps of foam lay on green glass as if stuck on
 // Mavericks: the underside of the falling lip, from the tip in, is water that comes apart: streaks of foam with dark water between. All one foam, it hung before the rider as smooth grey panes with a straight seam. The noise that is tied to the water is drawn out along the fall there, to even black and white bars; so more than half of it is the lumps of the lip, which are not
 float under=0.;if(uSl.x>0.&&vS.x>TIP&&vS.x<CAVE&&vS.y<.5){under=ss(TIP+1.,TIP+4.,vS.x+2.*(f2.r-.5))*(1.-ss(CAVE-34.,CAVE-10.,vS.x))*ss(-.8,-.1,vS.z)*(1.-ss(0.,.5,vS.y));float o2=.42*b1+.22*b2+.22*f1.b+.24*f2.r;o2=mix(.5+1.5*(lump-.555),o2,1.-.55*ss(.2,.6,vS.z));float open_=.25*ss(0.6,0.80,o2);thick*=mix(1.,open_,under);foam*=mix(1.,open_,under);under*=1.-ss(.74-.02,.74+.16,o2);}
 // Teahupo'o: under the lip the white runs out in uneven tongues a step from its edge, and beyond is dark water like the tube behind it. White all over and in shade, that strip was a row of flat grey teeth and panes
 // Pipeline the same: the edge that rolls under, seen along the wave, was an even grey band with ruled sides
 if(uCurtain>.5&&uT.w<.5&&vS.x>TIP-1.&&vS.x<CAVE&&vS.z>0.&&vS.y<.4){vec2 q=vec2(vUV.y,.03*vS.x);float m=texture(uFoam,q*.11+.3).a*.55+texture(uFoam,q*.43+.7).a*.45,w=1.-ss(0.,1.6,(vS.x-TIP+2.-9.*max(m-.38,0.))/3.);float on=ss(.1,.35,vS.z)*(1.-ss(.1,.4,vS.y));w=mix(1.,w,on);foam*=w;thick*=w;mass*=w;
  if(uCurtain<.9&&!gl_FrontFacing)c*=mix(vec3(1),vec3(.34,.71,.83),on*ss(TIP-1.,TIP+1.5,vS.x)*(1.-ss(TIP+9.,TIP+16.,vS.x)));} // Teahupo'o: past its torn white edge the lip goes on as a bare sheet to its blunt end, and that lies in the lip's own shade. Paler than the face behind, it was a see-through strip with a ruled edge
 if(uCurtain>.65&&uCurtain<.75&&uT.w<.5&&vS.x>CREST-2.&&vS.x<110.&&vS.z>0.&&vS.z<2.9){vec2 u=vec2(dFdx(vUV.y),dFdy(vUV.y)),e=vec2(dFdx(vS.z),dFdy(vS.z));float up=ss(.06,.3,dot(u,e)/max(dot(u,u),1e-9)*(vR.x<0.?-1.:1.))*(1.-ss(1.9,2.9,vS.z))*ss(CREST-2.,CREST+10.,vS.x)*(1.-ss(90.,110.,vS.x))*(1.-ss(0.,.45,vS.y));
  if(up>0.){vec2 k=vec2(vUV.y,.012*vS.x);float m=texture(uFoam,k*vec2(.23,.5)+.2).a*.45+texture(uFoam,k*vec2(.71,.8)+.6).a*.35+texture(uFoam,k*vec2(1.9,3.)+.4).b*.25,w=mix(1.,.08+.9*ss(.46,.66,m),up);foam*=w;thick*=w;}} // the inner end of a second peak (see fringe.js): there the lip is thin and the green shows through in streaks
 float all=max(foam,thick);
 if(all>.004){
  vec3 Nb=normalize(N*(back?-1.:1.)+vec3(0,.9*uB2.z*thick,0)),Ts=normalize(vT-Nb*dot(vT,Nb)+vec3(1e-5,0,0)),Zs=normalize(vec3(0,0,1)-Nb*Nb.z);vec3 fn=normalize(Nb-(G1-Nb*dot(G1,Nb))*uM.z*mix(.024,.018,uT.w)*(1.+1.1*uB2.z)*thick-(lb.y*Ts+lb.x*Zs));
  if(vS.x>143.&&vS.x<172.)crag=mix(crag,.9,.6*thick*ss(143.,147.,vS.x)*(1.-ss(164.,172.,vS.x))*(1.-ss(.6,1.2,vS.y)));float sl2=dot(fn,uSun),fd2=ss(-.45,1.,sl2),ao=mix(1.,mix(mix(uSl.x>0.?.62:.40,.60,uT.w),1.08,crag),thick)*(.36+.64*lb.z),low=mix(1.,(.46+.54*ss(-.02,.36,vS.w+.3*(vF.z-.4)))*(.70+.40*ss(.1,.7,vF.z)),uT.w*thick*ss(.1,.6,vS.y)); // Nazare: the lit side of the wall is its top and the heads of the lumps; below and between them it is in blue-grey shade
  float hid=thick*ss(143.,147.,vS.x)*(1.-ss(164.,172.,vS.x))*ss(.60,1.10,vS.y)*(1.-ss(3.4,4.8,vS.y))*(uB2.y<0.?ss(.7,1.8,dist/uM.z):1.);ao*=1.-hid*(.34-.30*ss(.10,.50,vS.w));low*=1.-.35*hid; // behind the crowd of src/crowd.js: what is seen between its heads is a hollow, in shade. Nazare: not near the eye, where no heads stand before it
  float lipf=max(ss(.05,.4,vF.y),uT.w<.5&&vS.x<CAVE?body2*ss(CREST-4.,CREST+12.,vS.x+8.*(f2.b-.5))*ss(0.,.3,vS.z):0.)*(1.-uB2.z*thick),down=uSl.x>0.?thick*ss(.05,.7,vS.y):0.;lipf*=1.-down;if(uB2.z>0.){float q=uB2.z*thick;sunv=mix(sunv,max(sunv,.45+.4*ss(.3,.7,b1)),q);amb=mix(amb,max(amb,.72),q);cv*=1.-q;} /* a wave that spills has no sheet: the white on the lip and that before it are one mass and in one light, or the edge between them is a ruled line. The same light comes on over the crest bit by bit: all at once it was a seam along the top of the broken wave. cv: nor is the light under it that which comes through water: a violet strip where the two meet */ if(uCurtain>0.&&vF.y>0.)lipf=max(lipf,ss(TIP-1.,TIP+1.5,vS.x)*(1.-ss(CAVE-24.,CAVE-4.,vS.x))*(1.-ss(.3,1.,vS.y))); /* the thin foam under a clear lip has the same light as the thick at its edge */ rq=min(rq,1.-.8*body2*ss(TIP,TIP+2.,vS.x)*(1.-ss(CAVE-24.,CAVE-4.,vS.x)));float inn=lipf*max(back&&vS.x<TIP-2.?1.:0.,ss(TIP-2.,TIP+4.,vS.x))*(1.-ss(.3,1.,vS.y))*(uSl.x>0.||uCurtain>0.&&uT.w>.5?ss(.04,.26,abs(dot(normalize(vN),V))):1./* a sheet on its edge: single pixels of its dark side past a fold were a dotted seam */),ambF=mix(amb,max(amb,.62),ss(.0,.5,vS.y));ambF=mix(mix(ambF,.25*amb,cv),mix(1.15,.46+.40*(1.-rq),inn),max(lipf,.45*uT.w*thick));if(uB2.z>0.)ambF=mix(ambF,ambF/(1.-.78*(1.-min(ambF,1.))),uB2.z*body2); /* a pocket with white walls: they light each other */ vec3 wet=mix(uScat*.9+vec3(.42,.50,.52),vec3(.92,.94,.95),mix(1.,ss(-.75,.45,hgt),thick*(uSl.x>0.?.35:1.))); // hollows show the water between the bubbles; under Mavericks' heavy lip the foam is too thick for that
  vec3 hr=skyA;if(uSunCol.b<.8*uSunCol.r)hr=env(normalize(vec3(V.x,.22,V.z)+vec3(uSun.x,.22,uSun.z)),6.);/* by day the two are one: no read */hr/=max(dot(hr,vec3(.3,.5,.2)),1e-3);hr=mix(hr,vec3(1.),.5);float warm=1.-ss(-.05,.13,(hr.b-hr.r)/max(hr.b,1e-3));vec3 skyF=mix(skyA,hr*dot(skyA,vec3(.3,.5,.2)),warm); // at sunset the sky is not the colour of uHor and uZen: foam takes it from the sky as it is drawn
  vec3 fc=wet*((uSl.x>0.?mix(skyA*mix(vec3(2.55,2.4,2.2),vec3(2.6,2.42,2.16),thick),skyF*2.4,warm)*(1.-lipf)+skyF*1.5*lipf:onFoam(skyF)*1.10+uSunCol*.10*thick*(1.-cv)*(1.-inn))*ambF*(.55+.45*mix(fn.y,.1,.55*inn))*ao+uSunCol*sunv*(1.-cv)*.88*mix(fd2,.3,.55*inn)*mix(1.,mix(.25,1.22,crag),thick)*(.36+.64*lb.z)*low+(uSl.x>0.?thru*1.3*(1.+.9*ao):mix(uThru.rgb,vec3(dot(uThru.rgb,vec3(.3,.5,.2))),.6)*(.3+.35*ao))*cv)*mix(1.,low,.5)+uScat*.14*light+lipf*uSunCol*(.05+.05*uT.w+.16*mix(f3.g,f2.a,inn))+uT.w*thick*low*uSunCol*(.10+.07*hgt); fc*=mix(vec3(1),vec3(.40,.50,.55),under);
  if(uCurtain>.9){float pit=1.-ss(.30,.86,.62*b1+.14*b2+.22*vF.z+.12*f1.b),day=ss(-.1,.5,dot(Nb,uSun));fc*=mix(vec3(1),mix(vec3(.60,.76,1.),vec3(.20,.29,.44),day),thick*(1.-lipf)*pit*ss(0.,.25,vS.y));} // broken water is a heap of lumps: only their crowns are near white, the hollows between them are lit by the blue of the sky alone. In the sun they need the more, or the lot burns out to one white
  else if(uCurtain>0.&&vF.x>.5)fc*=mix(vec3(1),vec3(.42,.52,.64),ss(.5,1.3,vF.x)*(1.-thick)*(1.-lipf)*(1.-ss(.30,.72,.55*f1.b+.25*f2.b+.20*pn))); // Teahupo'o: the closed white behind the front still boils: broad heads and duller hollows between them, not a sheet of paper
  vec3 lit=fc;if((uSl.x>0.||uT.w>.5&&uB2.y<0.)&&thick>.01)fc*=mix(vec3(1.07),vec3(.33,.375,.42),thick*(1.-lipf)*(1.-.65*ss(.35,.85,N.y))*(1.-ss(.34,.86,.50*b1+.34*b2+.26*vF.z+.16*f1.b))*ss(0.,.25,vS.y)*max(ss(143.,147.,vS.x),down)); // Mavericks and Nazare: the same: lit evenly, a wall close to him was cotton wool. Grey, not blue: so is the sky there. What faces up sees the whole sky and is shaded less: from above, the hollows were holes of dark sea
  if(down>.01){float s=.56-2.6*(Gw.y+.5*dot(Gw,uSun))+.55*(b1-.5)+.35*(vF.z-.5)+exp(-dist/(2.*uM.z))*(.30*(f3.r*.6+f2.r*.4-.42)+.15*(f3.g-.5));fc*=mix(vec3(1),mix(vec3(.40,.455,.50),vec3(1.06),ss(.0,1.,s)),down);} // Mavericks: down: a lip that has landed is no sheet any more but broken water, and is lit as such: lumps bright on top and in grey shade below. Lit as a falling sheet it was a smooth pale hill for seconds, in front of him who had fallen
  if(uSl.x>0.&&thick>.01&&vS.y>0.){float heap=max(down,thick*ss(0.,.25,vS.y)*exp(-dist/(1.2*uM.z)));fc=mix(fc,dot(fc,vec3(.3,.5,.2))*vec3(.97,1.01,1.),.65*heap*(1.-warm));} // Mavericks: near the eye its white is grey, not blue
  if(uT.w>.5&&uB2.y>=0.&&max(foam,thick)>.01&&vS.y>-.05){float by=exp(-dist/(1.6*uM.z)),w=max(thick,.9*ss(.3,.8,foam))*ss(-.05,.15,vS.y)*(1.-lipf)*ss(TIP-8.,TIP+10.,vS.x)*ss(.12,.7,by);if(w>.03){vec3 q=vec3(vPos.x-.72*sqrt(9.81*uM.z)*t,vPos.y,vPos.z)*.2;q+=.08*(d1.xyx-.5);vec3 g=abs(normalize(cross(dFdx(vPos),dFdy(vPos))));float side=ss(.43,.52,g.z/(g.z+g.y+g.x));float h=0.;if(side<1.){vec2 k=vec2(q.z,q.x-.8*q.y),kx=dFdx(k),ky=dFdy(k);vec4 m=textureGrad(uFoam,k,kx,ky),n=textureGrad(uFoam,k*3.7+.37,kx*3.7,ky*3.7);h=(1.-side)*(.26*m.b+.22*m.r+.32*n.r+.20*n.b);}if(side>0.){vec2 k=q.xy,kx=dFdx(k),ky=dFdy(k);vec4 m=textureGrad(uFoam,k,kx,ky),n=textureGrad(uFoam,k*3.7+.37,kx*3.7,ky*3.7);h+=side*(.26*m.b+.22*m.r+.32*n.r+.20*n.b);}foam=max(foam,.85*w);float g1=dot(fc,vec3(.3,.5,.2));fc=mix(fc,mix(g1,max(g1,dot(onFoam(skyF)*1.1+.5*uSunCol,vec3(.3,.5,.2))),.8)*vec3(.99,1.,1.01),.95*w);fc*=mix(vec3(1),mix(vec3(.50,.57,.61),vec3(1.06),ss(.28,.60,h)),w);}} // Jaws and Waimea: landed water close to the eye: froth that is drawn neither out along the wave nor down its flank (side: steep along the wave, it is laid on from there). Before, it was a smooth dome with a net on it, like a tent. Not on the falling lip
  if(close>.01)fc*=mix(vec3(1),mix(vec3(.54,.67,.75),vec3(1.05),ss(.05,.75,.5*web+.5*f3.g)),min(1.,1.5*close));
  if(uGap>0.&&thick>.01){float by=exp(-dist/(3.*uM.z))*thick*max((1.-lipf)*ss(TIP,TIP+8.,vS.x),ss(CREST-6.,CREST+6.,vS.x)*ss(1.,2.2,vS.z)),s=.58-1.9*(Gw.y+.5*dot(Gw,uSun))+1.3*(b2-.62)+.8*(f3.r*.55+f2.r*.45-.45)+.3*(f3.g-.5);fc*=mix(vec3(1),mix(vec3(.49,.56,.61),vec3(1.04),ss(.12,.80,s)),min(1.,1.4*by));} // Sunset: near the eye the broad noise has nothing left to show, and the broken wall was a smooth bank of snow beside the round heads of its splash: there the small lumps are lit from above and in grey shade below, with froth on them. All of it is read already
  if(uB2.z>0.){float by=exp(-dist/(7.*uM.z)),s=mix(.44*b1+.40*vF.z+.09+.75*(N.y-.55),.60-2.3*(Gw.y+.5*dot(Gw,uSun))+.35*(b1-.5)+.16*(N.y-.55)+.75*(f3.r*.6+f2.r*.4-.42)+.35*(f3.g-.5)+.35*(vF.z-.5),by);fc*=mix(vec3(1),mix(mix(vec3(.30,.40,.49),vec3(.42,.54,.58),by),vec3(1.03),ss(.32-.22*by,.92+.16*by,s)),uB2.z*thick*mix(.55,1.,exp(-dist/(12.*uM.z))));} // a wave that spills: only the crowns of the heap are white, its front and the hollows have the light of the sky alone. All in one white it was plaster. by: near the eye each lump is lit from above and in shade below (Gw), with fine froth on it: broad noise as shade was veins in marble there, and one even white from above was a snowdrift: so deep shade between the lumps, and bubbles (f3.g), with a soft edge near the eye: a sharp one was lichen on stone

  if(uT.w>.5&&uB2.y<0.&&thick>.01&&vS.y>-.1){float wall=thick*(1.-flat0)*(1.-lipf)*ss(CAVE-6.,CAVE+4.,vS.x)*ss(-.05,.25,vS.y)*(1.-ss(3.5,6.,vS.y))*(1.-ss(.70,.95,N.y)),up=-2.*(Gw.y+.5*dot(Gw,uSun))+.9*(b1-.5)+.4*(b2-.5);fc*=mix(vec3(1),mix(vec3(.38,.44,.50),vec3(1.14),ss(-.70,.32,up)),wall);} // Nazare: a fall of broken water 20 m high: each lump is lit from above and in blue-grey shade below, one before the other. In one white it was a chalk cliff
  if(uCurtain>0.&&uT.w>.5||uCurtain>.9)fc*=mix(vec3(1),(uCurtain>.9?vec3(.30,.44,.50):vec3(.20,.29,.36))*(uCurtain>.9?.30+1.5*ss(.35,.95,.7*b1+.4*b2):.55+.9*b1),ss(TIP+6.,TIP+20.,vS.x)*(1.-ss(CAVE+4.,CAVE+13.,vS.x))*ss(.35,.75,vS.y)*(1.-ss(1.3,2.8,vS.y))); // Jaws, Waimea: where the tube has closed, the white at its far end stands in the shade of the tube. Lit as in the open it was a bright disc with a sharp outline. At Pipeline the same: a white oval at the foot of the lip
  if(uT.w>.5&&uB2.y>=0.&&thick>.01)fc*=mix(vec3(1.05),vec3(.20,.33,.44),thick*(1.-lipf)*exp(-max(0.,dist/uM.z-.4)*1.2)*(1.-.35*ss(.35,.85,N.y))*(1.-ss(.45,.72,.46*b1+.34*b2+.26*vF.z+.18*f1.b+.16*(f3.r-.45)))*ss(.05,.35,vS.y)*ss(142.,146.,vS.x)); // Jaws, Waimea: the splash that rises before him: white crowns over blue-grey hollows. Lit evenly it was a painted hill
  if(uT.w>.5&&uB2.y>=0.&&thick>.01)fc*=mix(vec3(1),mix(vec3(.24,.36,.45),vec3(.94,.97,1.),ss(.42,.76,.42*b1+.30*b2+.26*vF.z+.20*f1.b+.25*(f3.r-.45)-.55*(Gw.y+.5*dot(Gw,uSun)))),.85*thick*ss(1.,1.9,vS.y)*ss(CREST-16.,CREST-6.,vS.x)*(1.-ss(TIP-2.,TIP+4.,vS.x))*exp(-dist/(9.*uM.z))); // the same two: the fallen lip, a heap of broken water: in one white its crest stood among the heads as a snow cone
  if((uT.w>.5||uB2.y<0.||uCurtain>0.&&uCurtain<.9)&&thick>.01){float by=thick*(1.-lipf)*exp(-dist/(2.*uM.z)),s=.62-1.7*(Gw.y+.5*dot(Gw,uSun))+.25*(b1-.5)+.75*(f3.r*.6+f2.r*.4-.42)+.35*(f3.g-.5);vec3 lo=vec3(.38,.51,.59);if(uT.w>.5&&uB2.y>=0.){s=.62-1.7*(Gw.y+.5*dot(Gw,uSun))+.45*(b1+b2-1.)+.30*(f1.b-.5)+.26*(f3.r*.6+f2.r*.4-.42)+.12*(f3.g-.5);lo=vec3(.46,.55,.61);} /* on the closed white of these two the finest foam showed as a net of small even meshes, like printed paper: there the shade comes from the lumps and the broad noises */fc*=mix(vec3(1),mix(lo,vec3(1.04),ss(.30,.92,s)),by);} // Jaws, Waimea, Nazare, Teahupo'o: near the eye each lump is lit from above and in shade below (Gw), with fine froth on it, as where a wave spills. In one light it was pale plastic
  if(uT.w>.5&&uB2.y>0.&&cv>0.){float z=cv*thick*ss(.2,.8,vS.y)*ss(TIP-4.,TIP+4.,vS.x);if(z>.02){vec2 q=vec2(vUV.y*.27+.03*(b2-.5),vS.x*.030);fc=mix(fc,dot(lit,vec3(.3,.5,.2))*mix(vec3(.07,.19,.28),vec3(.19,.36,.47),ss(.18,.86,texture(uFoam,q).b*.55+texture(uFoam,q*vec2(2.7,1.6)+.4).b*.45))*(1.+.5*(1.-ss(.5,1.8,vS.y))),.86*z);}} // the same: the closed end of the tube, seen from its mouth, lies deep under the lip: smooth and dark, with long soft streaks round it the way the water runs, lighter towards the opening. In full light it was a white plate, with every shade of froth on it blue marble, then denim
  if(uT.w>.5&&uB2.y>=0.&&lipf>.01&&dist<1.8*uM.z){float by=lipf*(1.-inn)*exp(-dist/(.45*uM.z));if(by>.02){vec2 q=vec2(vUV.y*.18,vS.x*.022),qx=dFdx(q),qy=dFdy(q),e=vec2(5.3,1.4);vec4 m=textureGrad(uFoam,q,qx,qy),k=textureGrad(uFoam,q*e+.37,qx*e,qy*e);float s=.36*m.b+.22*m.r+.24*k.r+.18*k.b-.35*(Gw.y+.5*dot(Gw,uSun))+.30*(b1-.5)+.22*(b2-.5),v=ss(.36,.64,s),g=1.-ss(.04,.40,abs(dot(normalize(vN),V))+.9*(k.r-.5)+.5*(m.b-.5));by=min(1.,1.6*by);fc=mix(fc*mix(vec3(1),mix(vec3(.18,.38,.46),vec3(1.05),vec3(v*v,v,mix(v,sqrt(v),.4))),by),1.3*uScat*light+.02,.9*g*by);}
   float w=min(1.,2.5*lipf*exp(-dist/(.9*uM.z))),l=dot(fc,vec3(.3,.5,.2));fc=mix(fc,l*mix(vec3(.42,1.02,1.20),vec3(.98,1.,1.01),ss(.38,1.,l/max(dot(lit,vec3(.3,.5,.2)),1e-3))),w); /* half white, half water is blue-green: under a warm sun it was a grey-brown smear */} // Jaws, Waimea: the falling lip a few metres from the eye: strands of white drawn out along the fall and green water between them, most of it where the sheet turns away (g), which breaks up its ruled outline. It was the one white without any shade near the eye and stood beside him as a plaster wall
  if(uT.w>.5&&uB2.y<0.&&thick>.01&&dist<2.4*uM.z){vec3 r=fc/max(lit,1e-4);fc+=lit*vec3(.33,.39,.45)*exp(-1.8*r)*thick*(1.-ss(1.,2.4,dist/uM.z));} // Nazare: near the eye the heads of the splash are gone (src/crowd.js), and the wall behind them, shaded three times over because they hide it, was a black cloud of smoke for two seconds after a fall. The darkest gets back what light the white around it throws in; what is only half dark stays
  if(drawn>.01)fc*=mix(vec3(1),mix(vec3(.42,.53,.64),vec3(1.06),ss(.30,.62,heap)),drawn*exp(-dist/(1.6*uM.z))); // the same, near the eye: froth and hollows from that second lace and a finer one laid in space (heap). In one light the white around him after a fall was smooth as wax
  if(close>.01&&uCurtain<.9)fc*=mix(vec3(1),mix(vec3(.50,.61,.70),vec3(1.05),ss(.15,.75,.5-1.5*(Gw.y+.5*dot(Gw,uSun))+.7*(b2-.5)+.5*(b1-.5)+.3*(f3.r-.4))),min(1.,1.4*close)); // Teahupo'o: a step from the eye the broken wave is a heap of lumps, each lit from above and in blue shade below. In one light it filled the picture with smooth white for seconds after the tube had closed
  if((uSl.x>0.||uT.w>.5&&uB2.y<0.)&&thick>.01){vec3 lo=(uSl.x>0.?.52:1.)*mix(skyF,vec3(dot(skyF,vec3(.3,.5,.2))),.45)*.95*mix(.48,1.35,ss(.05,.95,.5-1.7*(Gw.y+.5*dot(Gw,uSun))+.7*(b1-.5)+.5*(b2-.5)))*ss(0.,.6,thick)*(1.-lipf)*(1.-cv)*(uSl.x>0.?ss(TIP+4.,TIP,vS.x)+ss(142.,146.,vS.x):mix(.45,1.,ss(1.2,2.6,dist/uM.z)));fc=sqrt(fc*fc+lo*lo);} // Nazare: three shades one on the other left the hollows black as lava, from afar too. Broken water in the shade is still white under the whole sky: a floor for it, brighter on top of each lump (Gw). Less of it near the eye: there the line before has done most. Mavericks half of it, near the eye too: without it the humps there were grey rock
  if(uCurtain>.5&&uCurtain<.65&&lipf>.01&&vS.y>1.5){float old=lipf*ss(1.5,4.,vS.y),n= .5-1.6*(Gw.y+.5*dot(Gw,uSun))+.5*(b1-.5)+.5*(b2-.5)+.9*(f3.r*.6+f2.r*.4-.42);fc*=mix(vec3(1),mix(vec3(.50,.61,.70),vec3(1.04),ss(.10,.80,n)),old);} // Teahupo'o: seconds after it has come down the lip still stands there as a hill, and it is broken water: lumps, lace and blue hollows. Lit as a falling sheet it was a dome of plaster with a hard line where it met the foam before it
  if(flat0>0.)fc*=mix(vec3(1),mix(vec3(.50,.60,.67),vec3(.80,.85,.89),ss(.15,.85,.5*b1+.5*f2.r)),flat0);
  if(uT.w>.5&&vH>.01)fc*=mix(vec3(1),vec3(.46,.57,.66),(1.-thick)*(1.-lipf)*(1.-face)*(1.-ss(.25,.85,.6*win+.4*f1.b))); // the ridges are bright on top, the foam between them is thin and grey
  fc=mix(fc,dot(fc,vec3(.3,.5,.2))*vec3(.86,.99,1.06)*(.82+.30*lb.z)+uScat*.35*light*lb.z+uSunCol*(1.-rq)*(.05+.22*vs3),inn); float high=ss(.50,.80,uSunCol.b/max(uSunCol.r,1e-3));if(mass>0.)fc=mix(fc,dot(fc,vec3(.3,.5,.2))*mix(uSunCol/max(dot(uSunCol,vec3(.3,.5,.2)),1e-3)*1.12,vec3(1.12,1.14,1.14),.3+.7*high),.75*mass*(1.-inn)); if(uCurtain>0.&&vS.z>0.)fc+=mix(uSunCol,vec3(dot(uSunCol,vec3(.3,.5,.2))),.6*high)*max(mass,lipf)*(1.-inn)*(1.-ss(.3,1.,vS.y))*ss(.25,-.45,dot(Nb,uSun))*(.12+.75*vs*vs)*(1.-.5*lb.z)*(.55+.9*f2.r); /* high: 0 when the sun is low and its light gold, which white water then keeps. Torn water with the sun behind it is a lamp: it scatters most of the light forwards, more of it where it is thin, between the lumps */ // the side turned to the tube: in shade, lit by water, and through where it is thin
  if(uT.w>.5)fc=mix(fc,mix(uScat*2.6*light+.02,fc,ss(.12,.62,.55*f1.b+.45*f2.a+.12*(d2.b-.5)))*(.66+.46*f2.r+.18*f3.r),.85*inn); // Nazare from inside: the torn sheet is no plate, the light comes green through its thin places
  if(uSl.x>0.&&lipf>0.)fc=mix(fc,env(-V,3.),.55*lipf*pow(1.-clamp(abs(dot(Nb,V)),0.,1.),3.));
  if(uSl.x>0.&&lipf>0.)fc=mix(fc,dot(fc,vec3(.3,.5,.2))*mix(vec3(.98,1.,1.03),mix(hr,uSunCol/max(dot(uSunCol,vec3(.3,.5,.2)),1e-3),.4),warm*(1.-high))*(.72+.42*lb.z),lipf*(1.-inn))*mix(1.,(.42+.58*vE)*(.45+.75*lb.z),inn); // under it: darker the further in
  if(mass>0.)fc*=mix(vec3(1.),uT.w>.5&&uB2.y<0.?vec3(.40,.47,.55):vec3(.55,.65,.78),mass*(1.-inn)*deepen);if(uCurtain>.9&&mass>0.){float g=dot(fc,vec3(.3,.5,.2));fc=mix(fc,g*mix(vec3(.99,1.,1.01),vec3(.84,1.02,1.20),max(deepen,1.-ss(.25,.85,g))),.85*mass*(1.-inn)*(1.-warm));} // Pipeline: the sun of a winter afternoon is yellow, and with nothing cool against it the whole curtain was beige. White water is white in the light and blue-grey in its hollows. Not at sunset
  if(uSl.x>0.&&lipf>0.)fc*=mix(vec3(1.),mix(vec3(.24,.275,.30),vec3(1.05),fold),lipf*(1.-inn)*ss(-.3,.3,vS.z)); // Mavericks: the falling sheet hangs in folds a few metres wide, drawn out along the fall and falling with it, grey in the hollows. In one white it was a hill of snow
  if(uSl.x>0.&&lipf>0.){float w=lipf*(1.-inn)*ss(.0,.35,vS.z)*(1.-ss(TIP-3.,TIP-.5,vS.x));if(w>0.){float up=1.-ss(CREST+4.,CREST+12.,vS.x),lo=ss(TIP-12.,TIP-1.,vS.x),q=mix(ss(.36,.36-.12,glas+.07*(f2.a-.5)+.05*(b1-.5)+.12*up+.10*lo),ss(.56,.56-.24,fold+.34*(f2.a-.5)+.22*(b1-.5)+.25*up+.22*lo),max(ss(1.6,2.6,dist/uM.z),ss(-.45,-.1,vS.y))); /* close to it the broad blotches alone, but only while it falls: drawn out over the landed lip they were two smooth green panes as high as the wave */fc=mix(fc,uScat*2.6*light*(.75+.5*lb.z)+.10*env(reflect(-V,normalize(N)),3.),w*q);}} // and where it is thinnest the light comes through: green water between the white, with a torn border, less and less of it towards the edge, which is all foam, and none on the crest
  if(mouth>0.)fc=mix(fc,dot(fc,vec3(.3,.5,.2))*(uB2.y<0.?vec3(.50,1.03,1.12):vec3(.80,1.,1.03))*(uSl.x>0.?.10:mix(.16,.38,ss(.3,1.3,vS.y)))*(.45+1.1*f2.a)+(uSl.x>0.||uB2.y<0.?.6*c:vec3(0)),mouth); // Mavericks: the same place, only shaded: a white leaf at the far end of a black tube. There and at Nazare it takes the colour of the dark water about it, which shows through: covered whole, in a grey or black of its own, it was a patch with a jagged edge, as if cut from another picture
  c=mix(c,fc,(1.-(uSl.x>0.?.35:uB2.y<0.?.5:0.)*mouth)*all*mix((.52+.42*f2.r)*(1.-(.28+.22*grey)*uT.w*(1.-lipf)),.985,max(thick,uSl.x>0.?lipf:max(mass,.9*inn))));}
 if(uSl.x>0.&&gl_FrontFacing&&(vS.x<=CREST||vS.x>=90.&&vS.x<CAVE-4.)&&vS.z>0.&&vS.y<4.5)c=mix(c,uScat*1.1*(vS.x<=CREST?min(light,vec3(.22)):vec3(light))+.006+(vS.x<=CREST?.01:.04)*c,(vS.x<=CREST?1.:1.-ss(CAVE-16.,CAVE-4.,vS.x))*ss(.0,.2,vS.z)*(1.-ss(3.,4.5,vS.y))); // Mavericks: through the gaps of the lip one also saw the inside of its underside further in, a grey plate with ruled sides, and the inside of the wave's back, a white plank with stripes across. Dark water, like the next line. Not in the light of the crest: that made it a light green pane in the dark
 if(uSl.x>0.&&gl_FrontFacing&&vS.x>CREST&&vS.x<90.&&vS.z>-.2&&vS.y<2.4)c=mix(c,uScat*1.1*light+.006+.04*c,max(ss(.07,.22,-dot(normalize(vN),V))*(1.-ss(1.7,2.4,vS.y)),(1.-ss(.6,1.,vS.y))*max(ss(0.,.15,vS.y)*ss(1.,1.3,vS.z)*(1.-ss(52.,56.,vS.x)),ss(.2,.35,vS.y)*ss(.08,.2,abs(dot(normalize(cross(gx,gy)),V)))))*max(ss(CREST,CREST+4.,vS.x),ss(.2,.5,vS.z))*ss(-.2,.1,vS.z)); // Mavericks: where the underside of the lip is torn open one looked at the inside of its own back, in full light: a striped grey strip, and a white square where the mesh is coarse. There is water there, as dark as the rest. Only where the smooth normal turns away too: where the sheet folds over itself a sliver of its back shows from outside, and was a dotted dark line across the white
 if(uT.w>.5&&(uB2.y<0.||uM.z>23.)&&vS.x>TIP&&vS.x<CAVE-4.&&vS.z>0.&&vS.y<.6)c=mix(c,uScat*1.1*(uB2.y<0.?mix(light,max(light,vec3(.42)),ss(TIP+1.,TIP+3.,vS.x)):light)/* Nazare: as green as the wave behind it: nearly black, it was a ruled bar under the lip, like a hole */+.006+.04*c,(gl_FrontFacing?1.:ss(TIP+.5,TIP+5.,vS.x+5.*(f2.a-.5)))*(1.-ss(CAVE-24.,CAVE-6.,vS.x))*ss(.1,.4,vS.z)*(1.-ss(.3,.6,vS.y))); // Jaws, Nazare: between two tongues of the lip one looks at its underside, and through the gaps at the inside of it: dark water in the lip's shade. Lit as foam it was grey plates with ruled edges over the rider
 if(uSl.x>0.&&!gl_FrontFacing&&vS.x>CREST+4.&&vS.x<TIP&&vS.z>.2&&vS.y<1.)c=mix(c,uScat*1.1*light+.006+.04*c,ss(0.,.06,-dot(normalize(vN),V))); // Mavericks, from the tube: where the back of the lip turns over the edge of a fold single pixels of its white outer side stood there as a dashed line
 if(uT.w>.5&&uB2.y>=0.&&uM.z<=23.&&!gl_FrontFacing&&vS.x>TIP+2.&&vS.x<96.&&vS.z>.2)c=mix(c,uScat*1.1*light+.006+.04*c,.85*ss(TIP+2.,TIP+4.,vS.x)*(1.-ss(88.,96.,vS.x))*(1.-ss(-.05,.10,vS.y))); // Waimea: the underside hangs a little lower than the torn outer side, and its white edge ran along under that as a thin line
 if(uSl.x>0.&&!gl_FrontFacing&&vS.x>TIP+2.&&vS.x<108.&&vS.z>.2&&vS.y<.9){float m=.5*f2.a+.5*b1;c*=1.+(.40+1.1*m)*(1.-ss(86.,108.,vS.x))*ss(.2,.5,vS.z)*(1.-ss(.3,.9,vS.y));} // Mavericks: the underside is as light at its beginning as the inside of the outer side beside it, and darker further in: the one stood before the other as a black board
 if(uT.w>.5&&uB2.y>=0.&&uM.z>23.&&!gl_FrontFacing&&vS.x>TIP&&vS.x<118.&&vS.z>.2&&vS.y<.5&&dist<24.){vec2 k=vec2(vUV.y,.010*vS.x-.12*vS.z);float m=texture(uFoam,k*vec2(.21,1.)+.3).a*.45+texture(uFoam,k*vec2(.83,1.3)+.7).a*.35+texture(uFoam,k*vec2(2.7,2.)+.1).a*.20;c*=1.+(.5+2.1*ss(.3,.7,m))*ss(TIP,TIP+4.,vS.x)*(1.-ss(98.,118.,vS.x))*ss(.2,.6,vS.z)*(1.-ss(.12,.45,vS.y))*(1.-ss(10.,24.,dist));} // Jaws, from the tube: the underside was a black slab with ruled sides between two light sheets. The light comes through the lip there as well, in streaks along the fall
 c=haze(c,V,dist,vPos.y); // the same air as in front of the land
 if(uT.z>.5){vec3 q=vec3(.12);if(uT.z<1.5)q=vS.y>0.?mix(vec3(.95,.93,.85),vec3(.75,.35,.2),ss(0.,8.,vS.y)):(vS.z>0.?vec3(.1,.85,.65):mix(vec3(.05,.12,.3),vec3(.1,.5,.8),ss(-6.,0.,vS.z)));
  else if(uT.z<2.5){vec2 g=abs(fract(uv/(.25*uM.z))-.5);q=mix(vec3(.05,.3,.45),vec3(.95),ss(.44,.48,max(g.x,g.y)));}
  else q=vec3(1.-clamp(th/(.6*uM.z),0.,1.),amb,sunv);c=q*(.45+.65*max(n.y*.5+.5,0.));}
 if(uT.z<-1.5)c=uT.z>-2.5?vec3(F):uT.z>-3.5?vec3(ro):uT.z>-4.5?rs*.8:body*2.;
 o=vec4(tone(c),cover);}`;
// All water but the torn rim of the lip (src/fringe.js), which is a few columns of the mesh. A program that can throw a pixel away, or cover only a share of it, makes the chips of phones work out every sheet of water behind the one that is seen: so the rim has its own.
export const WATER_BODY_FS = WATER_FS.replace(/\/\*rim\*\/[^]*\/\*rim\*\//, ' float cover=1.,rq=1.;').replace(/\bvE\b(?!;)/g, '0.');

// Spray is stateless too: every particle's launch time and launch point come from the same break clock.
// One particle: id and the cell along the wave it starts from. Leaves where it is and its radius (0: not to be seen) in gP, in gA its axis times its stretch, how far it is ahead of where the lip lands (in L; 9: does not matter) and its crispness, colour in vC. gL: the height unit.
const GRAIN = `uniform vec3 uRight,uUp,uEye,uSun;uniform vec4 uP;uniform vec2 uAir; // z0 z1 wind count | wind out to sea and along the shore, m/s
uniform float uVeil; // above 0: the offshore veil is the main spray of this break (breaks.js, veil), made of streaks of mist (src/spindrift.js), this strong
uniform float uSpike; // share of the drops of the landing that fly as spikes (breaks.js, spikes)
uniform vec4 uK; // first id, first z cell, ids per cell, kind selector
vec4 gP,gA;float gL;
void grain(float id,float cell){gL=uW[1].y;
 float s=id*1.37+uV[1].w*17.13;vec4 h=vec4(h11(s),h11(s+1.7),h11(s+3.1),h11(s+5.3)),g=vec4(h11(s+7.7),h11(s+9.1),h11(s+11.9),h11(s+13.3));
 vec4 w=uW[1],v=uV[1];float L=w.y,z=mix(uP.x,uP.y,(cell+h.x)/32.),kind=uK.w,sp=sqrt(9.81*L);bool spike=false;vec4 b=vec4(0); // a spike: one particle drawn as a long thin spatter of drops along its path. They come in fans: 12 neighbours in the list leave one spot at one moment, each its own way
 if(uSpike>0.&&kind>.34&&kind<.74&&g.z<uSpike){spike=true;float S=cell*7.31+floor((id-uK.x-cell*uK.z)/12.)*1.93+uV[1].w*11.7;b=vec4(h11(S),h11(S+2.3),h11(S+4.1),h11(S+6.7));z=mix(uP.x,uP.y,(cell+b.x+.05*(h.x-.5))/32.);}
 vec4 save=w;J j=clockLite(1,z);gP=gA=vC=vec4(0);
 if(j.open>.42||abs(j.amp)<.01)return;
 float te;int col;vec3 v0;float life,size,al,drag,crisp=0.;bool thread=false,mist=kind>.15&&kind<.34; // thread: drops torn off the rim of a heavy lip, falling with it
 float hw=uAir.x;
 if(kind<.34){te=mix(-.35,v.z*1.05,g.x);col=int(TIP)-2;v0=vec3(-.20*sp-hw*.55,(.18+.38*h.y)*sp,(g.y-.5)*.12*sp)*1.;life=1.1+1.6*h.z;size=.012+.026*h.z*h.z;al=.62*(.45+uP.z/11.);drag=1.3;size*=uVeil>0.?.22:.5;crisp=.35;if(mist){te=mix(-1.7,v.z+1.2,g.x);col=te>.3?int(CREST):int(TIP)-2;float b=vn2(vec2(z*.5/L,te*.7+v.y*3.)),n=vn2(vec2(z*1.9/L+5.,te*1.1+v.y*3.)),tb=te+j.lag+.7*(b-.5),up=ss(-1.6,.5,tb);v0=vec3((.02+.30*h.y)*sp,(.05+up*(.62*h.w*h.w+.26*b+.24*n))*sp*mix(.6,1.1,uVeil),((g.y-.5)*.34+(n-.5)*.30)*sp);life=1.2+1.3*h.z;size=.12+.05*(1.-h.w)+.11*g.z*g.z;al=1.05*pow(8000./uP.w,.6)*uVeil*clamp(pow((1.1*sp+hw)/(1.1*sp+4.6),3.4),1.,2.2)*ss(-1.4,.1,tb)*ss(-.35,.5,b)*(1.-ss(.02,.30,j.open)); // 4.6 m/s: the usual wind of Pipeline; a stronger one tears off more, as at Nazare (src/plume.js) | tb: the clock without fingers, so a finger that runs ahead throws no pillar of its own. It grows as the crest nears its throw, densest at the foot, and leans this way and that
   drag=1.1;crisp=.12;}if(uB2.y<0.){size=.05+.10*h.z*h.z;al*=.30;}if(!mist&&g.w<.8){thread=true;te=mix(.12*v.z,v.z,g.x);float b=vn2(vec2(z*2.4/L,te*2.+v.y*5.)),back=h.y*h.y; // drops and shreds the falling lip sheds all along its edge, bunch by bunch. The air holds them back, the small ones most: they trail behind the edge, where the tube is dark behind them
   col=int(TIP)-1+int(2.*g.z);v0=(vec3(h.y,h.z,g.y)-vec3(.70,.85,.5))*vec3(.36,.22,.30)*sp;size=.012+.028*h.w*h.w;al=1.3*ss(.18,.58,b);drag=.5+1.6*back;life=.30+.55*g.z;crisp=1.;}} // single drops: the body of it is src/veil.glsl.js
 else if(kind<.74){ // landing: a third goes up as a tall curtain just after touchdown, the rest is thrown ahead; both leave from in front of the contact line
  float burst=.40+1.15*vn2(vec2(z*2.6/L,v.y+9.));bool up=g.y<(uSl.x>0.?.64:.40);te=v.z+mix(-.04,up?(uSl.x>0.?.95:.45):1.4,g.x*g.x);col=int(CAVE)+19+int(6.*h.w*h.w);
  v0=up?vec3((.10+.40*h.y)*sp,(.45+.85*h.z)*sp*burst,(g.w-.5)*.30*sp):vec3((.10+.85*h.y)*sp,(.25+1.05*h.z*h.z)*sp*burst,(g.w-.5)*.5*sp);
  life=(up?.9:.7)+1.1*g.z;size=.006+.026*h.w*h.w*h.w;al=.90;drag=.5;crisp=1.; // single drops: the body of it is src/crowd.js
  if(spike){te=v.z-.03+2.6*b.y*sqrt(b.y)+.20*g.x;col=int(CAVE)+19+int(6.*b.w);v0=vec3(.20+.75*b.z+.35*(h.y-.5),.25+.55*b.w+.45*(h.z-.4),(g.y-.5)*1.1)*(.18+1.05*h.w)*.85*sp;life=.45+.5*g.w;size=.085*(1.35-.65*h.w);al=1.15;float giant=ss(12.,28.,L);size*=1.+.3*giant;al+=.45*giant;}
 }
 else{te=v.z+mix(1.,7.5,g.x);col=int(mix(CREST,TIP,g.y));v0=vec3((.45+.55*h.y)*sp,(.12+.40*h.z*h.z)*sp,(g.w-.5)*.4*sp);life=.5+.9*g.z;size=.016+.045*g.w*g.w;al=.50;drag=.7;crisp=.6;if(uB2.y<0.){v0.y*=.45;al=.25;}}
 float tauNow=j.tau,age=(tauNow-te)*w.z;life*=sqrt(L/10.);if(age<0.||age>life||uKind[1].z<2.&&te>uKind[1].z)return; // a wave that only caps never throws the rest
 float row=rowOf(te,v.z);vec4 a=atlas0(col,row,j.m);float xm=blendXY(META,row,j.m).x;
 vec3 p0=vec3(j.xr+behind(j,te)+L*(xm+a.x),L*j.amp*a.y,z);if(thread)p0.xy-=normalize(a.zw+1e-4)*L*.02*g.y;if(spike)p0.xy+=L*vec2(.06,.02+.20*b.w)*ss(-.03,.3,te-v.z);
 v0.xy+=a.zw*sp*(thread?vec2(1):vec2(.55,kind<.34?.2:.0));
 float k=drag/sqrt(L/10.),ek=exp(-k*age),e=(1.-ek)/k;vec3 vt=vec3(-hw*.8,-9.81/k*.55,uAir.y*.8);if(kind<.34)vt.y=mist?-.5:-.9;vec3 p=p0+vt*age+(v0-vt)*e,vel=vt+(v0-vt)*ek;
 float q=age/life,old=mist?ss(.0,.5,q):0.;if(mist)p+=L*old*vec3(.3*(h.y-.5),.45*(g.w-.5),2.2*(fract(h.x*7.+h.z*3.)-.5));float r=L*size*pow(L/10.,-.2)*(.55+1.9*q)*1.15; // old: the air has stopped the mist and its eddies carry it apart, so it closes the gaps between the bunches it left the crest in. Where the lip has come down no more is torn off, and what is there thins away: left whole, it stood over the broken water as curtains of rain
p.y+=(thread?0.:crisp)*.6*r;if(p.y<-.5*r)return;
 float near=ss(.6*r,3.*r,length(p-uEye));if(spike){vec3 d=uEye-p;float off=length(d);p+=d/off*min(.21*L,.35*off);near*=ss(.25,.7,off/L);near*=clamp((mix(.4,1.15,ss(.7,2.2,off/L))-fract(g.x*7.31+h.x))/.15,0.,1.);if(near<=0.)return;} // as far towards the eye as the heads are drawn (src/crowd.js), or those would cover it. Near the eye the twelve of a fan lie over each other and each fills much of the picture: there more than half of them fade out
 vC=vec4(al*ss(0.,.07,q)*(1.-q)*(mist?(1.-.45*old)*(1.-ss(.1,1.3,tauNow-v.z)):thread?1.:1.-q)*(1.-ss(.1,.42,j.open))*near,h.y,g.z,.62+.38*ss(0.,.35*L,p.y));
 if(uSl.x>0.&&!thread&&kind>.34)vC.x*=mix(.25,1.,ss(.16*L,.46*L,p.y)); // Mavericks: the splash is a wall that grows out of the foot of the lip. Mist in front of it would hide where the two meet
 if(uB2.x>0.&&kind<.34&&!thread&&!mist){float n=rowOf(min(j.te,v.z),v.z);vec4 e=atlas0(int(TIP),n,j.m);vC.x*=1.-ss(-.15*L,.03*L,j.xr+behind(j,j.te)+L*(blendXY(META,n,j.m).x+e.x)-p.x+r)*max(ss(L*j.amp*e.y+.40*L,L*j.amp*e.y+.12*L,p.y),ss(v.z-.1,v.z+.2,j.te));} // Nazare: a rag this wide behind the edge is a pale disc in the dark of the tube
 if(vC.x<.012)return;if(thread){vec4 e4=atlas0(int(TIP),rowOf(min(j.te,v.z),v.z),j.m);float in1=j.xr+behind(j,j.te)+L*(blendXY(META,rowOf(min(j.te,v.z),v.z),j.m).x+e4.x)-p.x;vC.w=-.72*mix(1.,.30,ss(-.12*L,.04*L,in1)*max((uB2.x>0.?ss(L*j.amp*e4.y+.40*L,L*j.amp*e4.y+.12*L,p.y):ss(L*j.amp*e4.y+.20*L,L*j.amp*e4.y+.06*L,p.y)*ss(.3,.6,j.te)),ss(v.z-.1,v.z+.2,j.te)));} // below 0: a spatter of drops, not one, see SPRAY_FS. Behind the edge and below it they are in the dark of the tube, dimmer and mostly clear water: lit like those outside they were white dashes on black, and only dark they were soot on the lit roof
 vec2 d=vec2(dot(vel,uRight),dot(vel,uUp));float vl=length(d),an=h.z*6.28+q*1.5;vec2 ax=mix(vec2(cos(an),sin(an)),d/max(vl,.01),step(.01,crisp));float st=1.+(mist?1.1*(1.-old):thread?.4:crisp*.9)*ss(.05,.6,vl/sp);if(mist){float c=(h.x-.5)*2.6*old;ax=mat2(cos(c),sin(c),-sin(c),cos(c))*ax;} // and it forgets which way it was thrown: drawn out along that to the end, each patch was an upright bar in the sky
 // thrown water draws out along its path
 if(spike){st=mix(1.5,2.2,ss(.05,.5,vl/sp));vC.w=-1.;}
 float in0=9.;if(kind>.34&&kind<.74&&!(spike&&j.te>v.z+.15)){float n=rowOf(j.te,v.z);in0=(p.x-j.xr-behind(j,j.te))/L-blendXY(META,n,j.m).x-atlas0(int(CAVE)+19,n,j.m).x+.2*ss(.2,.5,j.te-v.z);}
 vC.x*=1.-.92*(1.-ss(-.04,.10,in0))*(1.-ss(.22,.36,p.y/L)); // SPRAY_FS draws these dark, as they are under the lip. But he who looks in sees them before white water, as brown dotted spots: so there are hardly any
 gP=vec4(p,r);gA=vec4(ax*st,in0,crisp);}
`, CORNER = `void corner(){if(gP.w<=0.){gl_Position=vec4(2,2,2,1);vQ=vC=vec4(0);vI=vec2(9);return;}
 vec2 at=aQ*(vC.w<0.?.9:mix(.9,.96,gA.w)),c;float st=length(gA.xy);c=(gA.xy*at.x+vec2(-gA.y,gA.x)*at.y/(st*sqrt(st)))*gP.w; // the square ends where SPRAY_FS leaves nothing to see
 vec3 p=gP.xyz+uRight*c.x+uUp*c.y;vI=vec2(gA.z+(p.x-gP.x)/gL,p.y/gL);vQ=vec4(at,gA.w,gA.w>0.?p.y/gP.w:9.);gl_Position=uVP*vec4(p,1);}
`;
// A square has four corners, and to work out the particle at each is four times the work. So src/engine.js does it once per particle, into three textures (GRAIN_FS): a line per cell, the ids of a cell side by side, the kinds next to each other, and SPRAY_GRAINS reads them. SPRAY_VS is for phones that cannot draw into 32-bit floats.
export const SPRAY_VS = `#version 300 es
${SURFACE}
${NOISE}
in vec2 aQ;uniform mat4 uVP;out vec4 vQ;out vec4 vC;out vec2 vI;
${GRAIN}${CORNER}void main(){grain(float(gl_InstanceID)+uK.x,uK.y+floor((float(gl_InstanceID)+.5)/uK.z));corner();}`;
export const GRAIN_FS = `#version 300 es
${SURFACE}
${NOISE}
uniform ivec2 uAt;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;vec4 vC; // uAt: corner of this kind of this wave
${GRAIN}void main(){vec2 q=floor(gl_FragCoord.xy)-vec2(uAt);grain(uK.x+q.y*uK.z+q.x,q.y);o0=gP;o1=gA;o2=vC;}`;
export const SPRAY_GRAINS = `#version 300 es
precision highp float;in vec2 aQ;uniform mat4 uVP;uniform vec3 uRight,uUp;uniform highp sampler2D uG0,uG1,uG2;uniform ivec4 uAt;uniform float uL;out vec4 vQ;out vec4 vC;out vec2 vI;vec4 gP,gA;float gL; // uAt: corner of this kind of this wave, first cell, ids per cell; uL: height unit of the wave
${CORNER}void main(){gL=uL;ivec2 q=uAt.xy+ivec2(gl_InstanceID%uAt.w,uAt.z+gl_InstanceID/uAt.w);gP=texelFetch(uG0,q,0);if(gP.w>0.){gA=texelFetch(uG1,q,0);vC=texelFetch(uG2,q,0);}corner();}`;
// n: a puff close to the eye showed the smallest cells of the foam picture one by one, as pale round dots in rows. Where such a cell is wider than a few pixels the picture is read coarser
export const SPRAY_FS = `#version 300 es
precision highp float;in vec4 vQ;in vec4 vC;in vec2 vI;out vec4 o;uniform sampler2D uFoam;uniform vec3 uSunCol,uZen,uHor;uniform float uExp;
${TONE}
void main(){float r=dot(vQ.xy,vQ.xy);if(r>1.)discard;vec2 w=vQ.xy*mix(.085,.12,vQ.z);float px=max(length(dFdx(w)),length(dFdy(w)))*float(textureSize(uFoam,0).x);vec4 n=texture(uFoam,w+vC.yz*7.,smoothstep(6.,2.5,px)*(3.6-log2(max(px,.1))));
 float m=(1.-r)*(.15+1.25*n.a*n.a+.5*n.r)-.12,a=vC.x*mix(smoothstep(0.,.85,m),(1.-r)*sqrt(1.-r)*mix(.22,1.25,smoothstep(.35,.80,n.g*.65+n.a*.45-.25*r))*smoothstep(.08,.55,n.a*.8+n.r*.4),vQ.z)*smoothstep(-.1,.7,vQ.w); // the last factor hides the straight cut at the waterline
 if(a<.003&&vC.w>=0.)discard;vec3 c=onFoam(mix(uHor,uZen,.35))*(.72+.34*n.a)+uSunCol*.62*(.50+.5*n.a+.2*vQ.y);if(vC.w<0.){c=mix(dot(c,vec3(.3,.5,.2))*vec3(.80,1.05,1.18),c,clamp(-1.5*vC.w,0.,1.));float fine=vC.w<-.9?clamp(.05*inversesqrt(abs(dFdx(vQ.x)*dFdy(vQ.y)-dFdx(vQ.y)*dFdy(vQ.x))+1e-7),1.,7.):1.;vec4 q=texture(uFoam,vQ.xy*vec2(.05,.10)*fine+vC.zy*5.,-.7);float T=.60+.45*(1.-min(vC.x,1.)*(1.-r));a=.88*smoothstep(T,T+.18,q.g*.75+q.a*.45+.5*(n.a-.5));a*=mix(.16,1.,clamp(-1.7*vC.w-.2,0.,1.));if(fine>1.)a*=mix(1.,.62,smoothstep(1.,5.,fine));if(a<.004)discard;}c*=mix(1.,mix(.20,.05,smoothstep(.02,.26,vI.y)),(1.-smoothstep(-.04,.10,vI.x))*(1.-smoothstep(.22,.36,vI.y)));o=vec4(tone(c*abs(vC.w))*a,a);}`; // the part of a heavy lip's splash that reaches back under the lip lies in the dark, most of all below the roof, until the tube has fallen in
export const WAKE_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform highp sampler2D uPrev;uniform vec4 uHit;uniform vec4 uShift; // uv, radius, strength
void main(){vec2 u=vP*.5+.5+uShift.xy;float e=1./256.;vec4 c=texture(uPrev,u);if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))c=vec4(0);
 float l=texture(uPrev,u+vec2(e,0)).x+texture(uPrev,u-vec2(e,0)).x+texture(uPrev,u+vec2(0,e)).x+texture(uPrev,u-vec2(0,e)).x;
 float v=(c.y+(l*.25-c.x)*1.1)*.985,h=(c.x+v)*.994;vec2 b=vP*.5+.5;vec2 d=(b-uHit.xy)/uHit.z;float g=exp(-dot(d,d));h-=uHit.w*g*.5;float f=c.z*.992+abs(uHit.w)*g*1.4;
 float m=smoothstep(0.,.06,min(min(b.x,1.-b.x),min(b.y,1.-b.y)));o=vec4(h*m,v*m,min(f,1.4)*m,0);}`;
// Reads every output of the water's vertex shader and does nothing else: what is left of the cost is the shape. The inputs are copied from that shader so the two always fit.
export const FLAT_FS = (() => { const v = [...WATER_VS.matchAll(/out (vec[234]) (v\w+);/g)]; return `#version 300 es
precision highp float;${v.map(m => `in ${m[1]} ${m[2]};`).join('')}out vec4 o;void main(){o=vec4(fract(${v.map(m => m[2] + '.x').join('+')}),0.,0.,1.);}`; })();
// The water that is drawn, in the shadows of the clouds. All that only borrows its shape (seen from below, wires, the flat one) goes without.
export const SEA_VS = shadedVS(WATER_VS, 'vPos.xz'), SEA_ROWS = shadedVS(WATER_ROWS, 'vPos.xz'), SEA_FS = shadedFS(WATER_FS), SEA_BODY_FS = shadedFS(WATER_BODY_FS);
