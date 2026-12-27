import { BEND, SHORE, PASS } from './field.js'; import { COLS, WIDTH, META, ROWS, ROW_V, ROW_T, LM, C0, T_PRE, T_POST, POST_K, SETTLE, WRAP } from './layout.js'; import { CAP, RIPPLES, TILE } from './rough.js'; import { FLOOR_GLSL } from './floor.glsl.js'; import { SLAB_GLSL, SLAB_VS, SLAB_FACE, SLAB_LIP } from './slab.js'; import { FRINGE_VS, FRINGE_FS } from './fringe.js'; import { CURTAIN_LIP } from './curtain.js'; import { HEX_GLSL, MEAN } from './hex.js'; import { WIND_GLSL } from './caps.js'; import { LAYER } from './haze.js'; import { RELIEF_VS, RELIEF_FS, SQUEEZE } from './relief.js'; import { LINEUP_GLSL } from './lineup.js'; import { BILLOWS_GLSL } from './billows.js';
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
uniform vec4 uB2;                        // wedge wedgeWidth - -
uniform vec4 uRx[2],uRz[2],uRa[2],uRp[2]; // chop: kx, kz, height and phase of eight waves
uniform vec4 uRg;                        // sum of their slopes, share of it along x, gain on the face, ripple height
uniform float uRb;                       // strongest ripples allowed
uniform vec4 uSh[2];                     // shelf: A z0 l0 half | m tread riser
uniform vec4 uBo[2];                     // boils: x z radius height now
uniform vec4 uB4;                        // surge: hold rate last (0: none) edge
uniform vec3 uB6;                        // where it slows: e0 ea eb
uniform vec3 uB5;                        // beach: x z-slope turn; x 0 = none
uniform vec4 uW[3];                      // prev,self,next: t-T, L, tu, zp
uniform vec4 uV[3];                      // m of the wave as a whole, seed td index
uniform vec4 uKind[3];                   // tan dx limit fast: how this wave breaks, see src/kinds.js
uniform vec4 uRide[3];                   // dir reach after wedge
const float BEND2=${f(BEND * BEND)};const int META=${META};const float CREST=${f(LM.crest)},TIP=${f(LM.tip)},CAVE=${f(LM.cave)},TOE=${f(LM.toe)},LAST=${f(COLS - 1)};
struct J{float m,lag,away,te,tau,xr,shift,amp,open,push,life,rise,row,crest,front,rear;vec4 meta;};
struct Prev{float crest,xr,open,te,foam;};
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
${LINEUP_GLSL}
${SLAB_GLSL}float softmin(float a,float b,float k){float d=abs(a-b)/k;return min(a,b)-k*log(1.+exp(-d));}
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
J clockLite(int k,float z){ // everything that needs no texture
 vec4 w=uW[k],v=uV[k],q=uKind[k],r=uRide[k];J j;float zr=r.x*(z-w.w),pw=uB0.z,d=sqrt(zr*zr+pw*pw)-pw,u=d-q.w;
 float xr=(d+(r.z-1.)*.5*(u+sqrt(u*u+BEND2)+q.w-sqrt(q.w*q.w+BEND2)))*(zr>=0.?1.:uB0.y)*q.x;vec4 own=lumps(k,z,v.x,w.y);xr+=own.x;j.m=own.y;
 j.tau=(w.x-xr/uB1.w)/w.z;
 j.open=ss(r.y-uB1.y,r.y+uB1.y,zr>=0.?zr:-zr*(.55+.45*uB0.y));
 float cap=mix(q.z<2.?mix(q.z,-1.5,ss(q.z+.8,q.z+4.,j.tau)):q.z,-1.5,sqrt(j.open)),top=min(v.z+${f(PASS.TO)},q.z),from=max(${f(PASS.LEAST)},${f(PASS.FROM)}-${f(PASS.DRIFT)}*max(0.,j.tau));if(q.z>=2.&&cap>from&&cap<top)cap=top-(top-from)*pow((top-cap)/(top-from),exp(clamp(j.tau/${f(PASS.RATE)},0.,${f(PASS.LAST)}))); // see passing() in src/field.js
 j.te=softmin(j.tau,cap,.35);j.lag=softmin(j.tau+own.w/(uB1.w*w.z),cap,.35)-j.te;j.away=uB1.w*w.z*(min(j.te+j.lag+${f(T_PRE)},0.)-min(j.te+${f(T_PRE)},0.)-j.lag);
 float a=1.-ss(mix(10.,6.,j.open),mix(14.,9.,j.open),j.tau),life=a;j.push=a; // see WaveField.life()
 if(uB4.z>0.){float s=(j.tau-softmin(j.tau,uB4.x,.35))*w.z,p=pow(max(0.,1.-s/uB4.z),.6),keep=a+(q.z<2.?0.:1.-a)*(1.-ss(uB4.w,uB4.w+70.,z))*(1.-ss(.02,.4,j.open));j.push=keep*p;life=keep*p*p;}
 float g=zr/uB2.y,wedge=uB2.x>0.?1.+uB2.x*r.w*(exp(-g*g)-1.):1.;
 float ld=z*abs(z)*uB0.w;j.xr=xr+q.y+(ld>0.?uB0.x*ld/sqrt(1.+ld*ld):-uB1.z*z*z/(1.+z*z*${f(1 / (WRAP * WRAP))}));if(uB5.x>0.){float su=z-${f(SHORE)},e=uB5.x+uB5.y*z+uB5.z*.5*(su+sqrt(su*su+${f(SHORE * SHORE)})),q=1.-ss(e-mix(18.,45.,ss(1.5,4.,j.tau)),e+8.,j.xr+w.y*min(1.05*j.tau,.66+.745*j.tau));life*=q;j.push*=q;}
 j.rise=mix(uLe.x,1.,ss(uLe.y,uLe.z,j.tau));life*=j.rise;j.push*=j.rise;j.amp=wedge*(1.-.45*j.open)*(uLe.x<1.?1.:mix(.62,1.,ss(-13.,-6.,j.tau)))*life*own.z*wall(k,z,j.te+j.lag,v.z,w.x);
 j.life=life;j.shift=uB1.w*w.z*(min(j.te+${f(T_PRE)},0.)+(j.tau-j.te));
 j.row=rowOf(j.te,v.z);return j;}
J clock(int k,float z){vec4 w=uW[k],v=uV[k];J j=clockLite(k,z);j.meta=vec4(blendXY(META,j.row,j.m),0,0);j.crest=j.xr+j.shift+w.y*j.meta.x;if(k==1)j.away+=w.y*(blendXY(META,rowOf(j.te+j.lag,v.z),j.m).x-j.meta.x); // only the own wave needs it
 if(uB4.z>0.){float p=uB0.z,u=j.crest-uB6.x-(z>=0.?uB6.y:uB6.z)*(sqrt(z*z+p*p)-p);if(u>0.){float m=(uB4.y-1.)*(u-${f(SETTLE)}*(1.-exp(-u/${f(SETTLE)})));j.crest+=m;j.shift+=m;}} // WaveField.settle()
 return j;}
// How white the water still is: fades with the break clock, or with the surge where there is one.
float white(J j,float from,float to,float from0){return max(1.-ss(from,to,j.tau-from0),uB4.z>0.?.9*ss(2.,3.,j.te)*ss(0.,.4,j.push)*ss(uB4.x-1.,uB4.x+1.,j.tau):0.);}
Prev prevClock;
J joints(float z){J j=clock(1,z),p=clock(0,z);j.meta.zw=blendUV(META,j.row,j.m);prevClock=Prev(p.crest,p.xr,p.open,p.te,white(p,9.,14.,0.));j.front=.5*(j.crest+p.crest);j.rear=.5*(j.crest+clock(2,z).crest);return j;}
float chop(vec2 p,float n,out vec2 g){float h=0.,k=exp2(-n);g=vec2(0);for(int i=0;i<2;i++){vec4 q=uRx[i]*p.x*k+uRz[i]*p.y+uRp[i]+n*(2.1*(vec4(0,1,2,3)+4.*float(i))+1.),c=cos(q)*uRa[i];h+=dot(sin(q),uRa[i]);g+=vec2(dot(c,uRx[i])*k,dot(c,uRz[i]));}return h;} // n: which copy, see src/relief.js
float fade(J j,float x){return j.life/j.rise*ss(0.,.8*(j.crest-j.rear),x-j.rear)*ss(0.,.8*(j.front-j.crest),j.front-x);}
struct P{vec2 p;float row,label,m;};
P section(J j,int col,float z){
 vec4 w=uW[1],v=uV[1];float g=(float(col)-TIP)/7.,far=max(1.-ss(28.,45.,float(col)),ss(156.,180.,float(col))); // FAR in src/field.js
 float rag=exp(-g*g)*ragged(z,j.te,w.y,v.y,v.z),row=rowOf(j.te+rag+far*j.lag,v.z);
 P o;o.row=row;o.m=j.m;vec2 q=blendXY(col,row,j.m);
 float x=j.xr+j.shift+far*j.away+w.y*(j.meta.x+q.x),y=w.y*j.amp*q.y;
 if(col<30)x=max(x,j.rear);else if(float(col)>CAVE)x=min(x,j.front);
 y*=ss(0.,.9*w.y,x-j.rear)*ss(0.,.9*w.y,j.front-x);
 o.p=vec2(x,y);o.label=x;return o;}
float labelAt(P p,int col){return p.label+uW[1].y*blendLabel(col,p.row,p.m);}   // material coordinate: where this water started
int span(int c){int d=20-abs(c-56);return d>0?1+min(7,d>>1):1;}
${RELIEF_VS}
float dss(float a,float b,float x){x=(x-a)/(b-a);return x<=0.||x>=1.?0.:6.*x*(1.-x)/(b-a);}
float spread(float l,float fd){return ss(.01,.06,l)*ss(.015,.1,fd);}
vec2 lie(vec2 d,float fd){float l=length(d),k=spread(l,fd);return k>0.?mix(vec2(1,0),d/l,k):vec2(1,0);} // direction of the section, level where columns lie on top of each other
struct Bump{float h,l,z,rip,q;vec4 up;}; // displacement along the normal, its slopes along the label and z, strength of the ripples, squeeze
// Chop, steps and strength of the ripples at one place: the maths of WaveField.bumpy() and src/rough.js. ds: the section from the column behind to the one ahead, dl: change of label over it, fd: fade().
Bump bumps(J j,float c,float x,float z,float label,vec2 ds,float dl,float fd){
 float l=length(ds),ok=spread(l,fd),tx=lie(ds,fd).x,q=mix(1.,ok>0.?clamp(abs(dl)/l,.25,4.5):1.,ok*fd*ss(0.,10.,min(c,LAST-c))),td=uV[1].z,W=ss(.05,.5+.5*ss(-1.6,-.6,j.te),tx),own=ss(0.,.015,fd),th=own*ss(-.5,-.1,j.te);Bump b=Bump(0.,0.,0.,0.,q,rises(c,j.te,td,q,tx,fd)); // up: strengths of the relief
 if(th>0.&&c>=0.){float s=20.*ss(td-.3,td+.2,j.te)-5.+13.*ss(-.4,.3,j.te);W*=1.-th*ss(46.,60.,c)*(1.-ss(131.+s,145.+s,c));}
 if(W<=0.||uRg.x<=0.)return b;
 float e=min(q,2.),on=c<0.?0.:own*ss(-3.,-1.,j.te)*ss(46.,62.,c)*(1.-ss(160.,182.,c)),G=(1.+.25*(sin(.083*x+.031*z+1.)+sin(.052*z-.049*x+4.)))*sqrt(q)*mix(1.,uRg.z,on),g=W*min(G,${f(CAP.chop)}/(uRg.x*sqrt(e*e*uRg.y+1.-uRg.y)));
 vec2 u=vec2(0),v=u;float h=0.;if(fd>0.){vec3 k=relCopies(.5*b.up.w);for(int m=0;m<2;m++){float s=m==0?k.y:k.z;if(s<1e-5)continue;vec2 g;h+=fd*s*chop(vec2(label,z),k.x+float(m),g);u+=s*g;}}if(fd<1.)h+=(1.-fd)*chop(vec2(x,z),0.,v);u=mix(v,u,fd)*g;b.h=h*g;b.l=u.x;b.z=u.y;b.rip=W*min(G*uRg.w,uRb/clamp(q,1.,${f(SQUEEZE)}));
 if(uSh[0].x>0.&&c>=0.){vec4 H=uSh[0],K=uSh[1];float a=(z-H.y)/H.w,st=(l>1e-4?abs(ds.y)/l:0.)/max(tx,.05),m=label-H.z-K.x*(z-H.y),e=K.y+K.z;if(abs(a)<1.&&m>0.&&m<e){
  float E=(1.-a*a)*(1.-a*a),A=H.x*W*clamp((${f(CAP.step)}-st)/(1.+${f(CAP.step)}*st)/(.577*q),0.,1.)*ss(0.,.25,fd)*ss(-2.4,-1.,j.te)*(1.-ss(.45*td,td,j.te)),s=ss(0.,K.y,m)-ss(K.y,e,m),sl=E*A*(dss(0.,K.y,m)-dss(K.y,e,m));b.h+=A*E*s;b.l+=sl;b.z+=A*s*-4.*a*(1.-a*a)/H.w-K.x*sl;}}
 for(int i=0;i<2;i++)if(uBo[i].w>0.){vec2 a=(vec2(x,z)-uBo[i].xy)/uBo[i].z;float d=dot(a,a),e=d>16.?0.:exp(-d),A=W*uBo[i].w;b.h+=A*(1.-.7*d)*e;a*=A*e*-2.*(1.7-.7*d)/uBo[i].z;b.l+=a.x;b.z+=a.y;}
 return b;}
${BILLOWS_GLSL}`;
export const PARITY_VS = `#version 300 es
${SURFACE}
in vec2 aP;out vec4 oP;out vec4 oB;void main(){int c=int(aP.x+.5);float z=aP.y;J j=joints(z);P p=section(j,c,z);int ca=max(c-span(c),0),cb=min(c+span(c),int(LAST));P a=section(j,ca,z),b=section(j,cb,z);vec2 ds=b.p-a.p;float lb=labelAt(p,c),fd=fade(j,p.p.x);
 Bump m=bumps(j,float(c),p.p.x,z,lb,ds,labelAt(b,cb)-labelAt(a,ca),fd);vec2 T=lie(ds,fd);m.h+=fd*billows(j,float(c),p.p,z,T).x;oP=vec4(p.p+m.h*vec2(c>0&&c<int(LAST)?-T.y*fd:0.,T.x)+vec2(0,relief(vec2(lb,z),m.up,0.)),lb,j.te);oB=vec4(m.h,m.l,m.z,m.rip);gl_Position=vec4(0);}`;
export const PARITY_FS = `#version 300 es
precision mediump float;out vec4 c;void main(){c=vec4(1);}`;

export const WATER_VS = `#version 300 es
${SURFACE}
${NOISE}
const float GRID_A=${f(GRID[0])},GRID_B=${f(GRID[1])},GRID_C=${f(GRID[2])},COARSE=.04;
in vec2 aG;                              // column code, alongshore parameter
uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uGrid; // zc inner rowStep foamLife
uniform vec4 uFr;                        // torn edge of the lip, see src/fringe.js
uniform vec2 uOuter;                     // 1 if this strip is the seaward / shoreward end
out vec3 vPos;out vec3 vN;out vec3 vT;out vec4 vUV;out vec4 vS;out vec4 vK;out vec4 vF;out vec4 vQ;out float vD;out vec3 vL;out vec4 vC;out vec3 vR;out float vE;out vec3 vG; // vL, vC: relief, gradient of the label over the surface and strengths. vR: vD: which way along z the tube runs in | ripples: slope along T, along z, and how much they follow the label instead of x
void main(){
 vE=0.;float k=aG.y,k3=k*k*k,z=uGrid.x+uGrid.y*(GRID_A*k+GRID_B*k3)+GRID_C*k3*k3*k3*k3*k3;J j=joints(z);vec4 w=uW[1],v=uV[1];float L=w.y;
 float rear=mix(j.rear,min(j.rear,j.crest)-${f(SEA)},uOuter.x),front=mix(j.front,j.front+9000.,uOuter.y);
 float c=aG.x;vec3 pos,N,T;vec4 aux=vec4(0,2.,0.,3.1416);float label,stretch=1.,dl=1.;vL=vec3(1,0,0);float tez=0.;vec2 ds=vec2(1,0),raw=ds;int col=int(clamp(c,0.,LAST)+.5);
 P p=section(j,col,z);vec4 aux0=atlas1(col,p.row,j.m);p.label+=L*aux0.x;
 if(c<0.){float q=1.+c/21.;q=uOuter.x>.5?1.-pow(1.-q,4.):q;float x0=p.p.x;x0=max(x0,j.rear);float x=mix(rear,x0,q);pos=vec3(x,0,z);label=x+L*aux0.x;N=vec3(0,1,0);T=vec3(1,0,0);}
 else if(c>LAST){float q=(c-LAST)/13.;q=uOuter.y>.5?pow(q,3.5):q;float s=COARSE*(uGrid.y*(GRID_A+3.*GRID_B*k*k)+15.*GRID_C*k3*k3*k3*k3*k*k),e=min(.25*uB1.z*s*s,.5*(front-p.p.x));float x=mix(p.p.x,front+(.2*L+e)*(1.-uOuter.y),q);pos=vec3(x,-min(.02*e,1.)*q*(1.-uOuter.y),z);label=x+L*aux0.x;N=vec3(0,1,0);T=vec3(1,0,0);} // laps over the next strip, whose rows differ, or the sky shows through the joint
 else{
  int ca=max(col-span(col),0),cb=min(col+span(col),int(LAST));P a=section(j,ca,z),b=section(j,cb,z);float e=.02*L;J je=clock(1,z+e);je.front=j.front+je.crest-j.crest;je.rear=j.rear+je.crest-j.crest;P q=section(je,col,z+e);tez=(je.te-j.te)/e;
  ds=raw=b.p-a.p;dl=labelAt(b,cb)-labelAt(a,ca);float l=max(length(ds),1e-4);if(l<1e-3*L)ds=(c<30.||c>TOE||p.p.x>j.front-.01*L||j.te>v.z+2.||j.amp<.25?vec2(1e-2,0.):vec2(1e-3,-1e-2))*L*.1,l=length(ds);
  stretch=clamp(dl/l,.12,1.6);T=vec3(ds/l,0);
  vec3 dz=vec3(q.p-p.p,e);N=normalize(cross(dz,vec3(ds,0)));{vec3 W=cross(N,T);float s=dl/l,g=dot(dz,W);vL=s*T+(abs(g)>1e-3*e?clamp((labelAt(q,col)-p.label-s*dot(dz,T))/g,-4.,4.):0.)*W;}pos=vec3(p.p,z);label=p.label;aux=mix(aux,aux0,j.life);} // a wave that has sunk away shades nothing
 // ---- foam state from the break clock ----
 float post=j.te-v.z,reefOn=1.-ss(.7,1.,j.open),sp=sqrt(9.81*L),tq=w.x*sp/L;
 float dx=pos.x-j.crest,dC=dx/L,cb=.72*sp,dist=pos.x-(j.xr+j.shift+L*(j.meta.x+j.meta.z)),pb=post,rg=1.;
 float body=0.,film=0.,seam=1.,lead=0.;                  // thick aerated water; 0 where the lip meets the trough
 if(c>=0.&&c<=LAST&&post>-.05&&reefOn>0.){
  // ragged alongshore: pb delays the whitening, rg sets how far each tongue of foam runs ahead
  pb-=.42*vn2(vec2(z*2.3/L+v.y*3.,v.y))+.16*vn2(vec2(z*7.9/L,v.y+4.));if(c>TIP)rg=.25+1.05*vn2(vec2(z*1.7/L+v.y,tq*.55))+.6*vn2(vec2(z*5.3/L,tq*1.1+3.));
  float outer=ss(CREST-10.,TIP,c)*(1.-ss(TIP+2.,TIP+8.,c)),cyy=j.meta.w*L*j.amp;
  body=outer*ss(-.02,.75,pb-.30*(TIP-c)/(TIP-CREST));seam=ss(.02,.30,length(vec2(dist,pos.y-cyy))/L);
  if(c>CAVE)body=max(body,ss(-.06,.35,pb)*exp(-pow(max(0.,dist)/(L*(.20+.06*min(post,3.))*rg),2.))*ss(-.25*L,-.02*L,dist));
  if(c>CAVE&&uB2.x>0.){lead=atlas1(META,j.row,j.m).y;body=max(body,ss(-.02,.18,post)*(1.-ss(lead,lead+.08+.10*rg,dist/L)));}else if(uB2.x>0.)body=max(body,ss(.3,.9,pb)*ss(CREST-18.,CREST-6.,c)); // the splash is a wall of white water, as far as it reaches
  if(c>CAVE&&uBw.z>0.)body=max(body,min(1.,uBw.z)*ss(-.03,.10,post)*(1.-ss(3.,5.,post))*ss(-.10,-.02,dist/L)*(1.-ss(.40,.50+.12*rg,dist/L))); // the roller of src/billows.js is white from the moment of the landing
  float collapse=ss(.9-.45*uBw.z,1.9-.7*uBw.z,pb);if(c>TIP)body=max(body,collapse*(1.-ss(CAVE+6.,CAVE+14.+20.*rg,c)));
  if(c>CAVE){body=max(body,ss(-.04,.16,mix(post,pb,.3))*(1.-ss(3.,5.5,post))*max(ss(.004,.03+.05*rg,pos.y/L),ss(.02,.06+.03*rg,(pos.y-cyy)/L)*(1.-ss(.3,.45+.3*rg,dist/L)))*ss(-.05*L,.03*L,dist)*.9);film=.78*max(ss(-.06,.6,pb),min(1.,uBw.z)*ss(-.05,.08,post))*exp(-pow(max(0.,dist)/(L*(.55+.10*min(post,4.))*rg),2.))*reefOn*(1.-ss(5.,11.,post));} // thrown water is white, also down in the trough where the lip landed; a thin film runs out ahead of it
  if(c<=CREST)body=max(body,ss(.6,2.0,pb)*exp(-pow(dC/(-.55),2.)*1.));else if(c<=TIP)body=max(body,.92*ss(.9,2.4,pb));
  body*=reefOn*white(j,7.,12.5,v.z);
 }
 float feather=(c>=0.&&c<=LAST)?exp(-pow((c-TIP)/(c<TIP?10.:6.),2.))*ss(-.45,.45,j.te)*reefOn*(1.-ss(.4,1.,post)):0.;
 if(uB2.x>0.&&uKind[1].z>2.&&c>=0.&&c<=LAST){float n=vn2(vec2(z*3.1/L+v.y*5.,tq*.35)),m=vn2(vec2(z*9./L,v.y+tq*.8)),d=(j.meta.y*L*j.amp-pos.y)/L,gone=1.-ss(1.1,1.9,post);
  // Nazare. The crest feathers for seconds along a wide stretch, a thin white band; then the lip falls as a torn curtain, white from the top and along its edge, green between.
  float band=ss(CREST-9.,CREST+1.,c)*(1.-ss(.012,.03+.05*m*ss(-1.5,.3,j.te),d))*(1.-ss(TIP+3.,TIP+9.,c));feather=max(feather,ss(-2.4,-.6,j.te+.9*(n-.5))*band*gone*reefOn);
  float fall=ss(-.05,.35,j.te+.3*(n-.5)),edge=ss(TIP-9.,TIP-1.,c)*(1.-ss(TIP+3.,TIP+16.,c)),sheet=ss(CREST-16.,CREST-7.,c)*(1.-ss(TIP+15.,TIP+32.,c));feather=max(feather,reefOn*gone*fall*sheet*(1.+.4*clamp(.7*n*m+.6*edge+.6*(1.-ss(.0,.2,d))+.8*(1.-ss(.45,1.1,j.te+.4*(m-.5))),0.,1.)));} // above 1: how white the curtain is, see WATER_FS
 if(uB1.x>0.&&c>=0.&&c<=LAST)feather=max(feather,min(1.,uB1.x)*.85*exp(-pow((c-TIP)/(c<TIP?12.:9.+14.*ss(-1.,.3,j.te)),2.))*ss(-1.9,-.3,j.te)*reefOn*(1.-ss(.4,1.,post))*(.35+.65*vn2(vec2(z*3.1/L+v.y,w.x*.6)))); // onshore wind: the crest crumbles before it throws
 if(uKind[1].z<2.&&c>=0.&&c<=LAST){float s=(z-w.w)/(1.7*L),low=mix(TIP+2.,CAVE+16.,ss(.4,3.5,j.tau));feather=max(feather,exp(-s*s)*ss(CREST-6.,CREST+6.,c)*(1.-ss(low-16.,low,c))*ss(-.1,.5,j.tau)*(1.-ss(2.5,5.5,j.tau)));} // a wave that only caps: a patch of foam at the peak slides part way down and dies
 // time since whitewater last passed this patch of water, from this wave or the one before it; both strips of a joint use the same formula
 float ownAge=(j.crest-pos.x)/cb,own=ss(0.,L,pos.x-j.xr-.3*L)*ss(.4,1.2,post)*reefOn;
 Prev pj=prevClock;float Lp=uW[0].y,pAge=(pj.crest-label)/(.72*sqrt(9.81*Lp)),pr=ss(0.,Lp,label-pj.xr-.3*Lp)*(1.-ss(.25,.75,pj.open))*ss(.4,1.2,pj.te-uV[0].z);
 float resid=max(own*exp(-max(ownAge,0.)/uGrid.w)*ss(-.34*L,-.06*L,j.crest-pos.x)*white(j,9.,14.,0.),pr*exp(-max(pAge,0.)/uGrid.w)*step(j.crest-.2*L,pos.x+1e-3)*pj.foam);
${SLAB_VS}${FRINGE_VS} if(uOuter.y>.5)resid*=1.-ss(L*3.,L*14.,pos.x-j.crest);
 float kk=fade(j,pos.x);Bump bm=bumps(j,c>LAST?-1.:c,pos.x,z,label,raw,dl,kk);{vec2 t=lie(raw,kk);float near=1.-ss(300.,1100.,distance(pos,uEye));bm.h*=near;pos+=vec3(c>0.&&c<LAST?-t.y*kk*bm.h:0.,t.x*bm.h,0); // chop is under a pixel far out, where the mesh is too coarse for it
  {float dzr=uGrid.y*(GRID_A+3.*GRID_B*k*k)*uGrid.z,dcs=.75*length(raw)/float(span(col));vC=bm.up;if(near>0.)pos.y+=near*relief(vec2(label,z),bm.up,log2(max(max(dzr,.5*dcs)*8.,1.)));} // relief: waves shorter than the mesh can carry are left to the light
  N=normalize(N-T*bm.l*bm.q*near-vec3(0,0,bm.z*near));vR=vec3(bm.rip*bm.q/stretch,bm.rip,kk);}
 float lift=0.;if(c>=0.&&c<=LAST&&kk>0.){vec2 t=lie(raw,kk);vec3 m=kk*billows(j,c,p.p,z,t);if(m.x!=0.){pos+=vec3(-t.y*kk*m.x,t.x*m.x,0);m.z+=kk*clamp(billowRoll.y*tez,-1.5,1.5);N=normalize(N-T*m.y-vec3(0,0,m.z));lift=clamp((m.x-kk*billowRoll.x)/(uBw.x*L),-.4,1.);}} // lumps of whitewater, as in WaveField.bumpy()
 vG=N;
 // Whitewater frame: sd runs over the crest and down the front, so the roller can pour down it for ever without a reset.
 // Foam behind the crest and ahead of the toe sits on still water instead (world x). roll says which of the two rules.
 float bump=0.,sd=dx+ss(CREST-4.,CREST+10.,c)*(j.meta.y*L*j.amp-p.p.y*(c>CAVE&&uB2.x<=0.?.25:1.)),roll=0.,xs=pos.x;vec2 pw=vec2(1);
  // Each wave leaves the water about L further in. Texture coordinates count those shifts, so foam and ripples stay put when the next strip takes over.
 float Lf=uB1.w*uB1.w/${f(C0 * C0 * 9.81)},tex=label-Lf*v.w-(1.-kk)*(dx<0.?Lf+L*aux0.x:ss(TOE,LAST,c)*L*aux0.x);
 if(resid>.004)pw=mix(pw,vec2(vn2(vec2(tex,z)*.62/Lf),vn2(vec2(z,tex)*1.7/Lf)),ss(.004,.25,resid));  // slow noise: patches of open water between the foam, and the warp of its texture
 if(body>.02){
  roll=ss(-.34*L,-.02*L,dx)*(1.-ss(-.04*L,.24*L,dist-lead*L)*ss(.7,1.6,post));
  float fz=pow(L/10.,.35)/L,fr=4.6*fz,old=1.-ss(2.5,8.5,post);
  vec4 n1;vec3 gr=vec3(0);float zq=z*fr+v.y*7.;
  if(roll>.004){n1=noised(vec3(sd*fr-tq*.5*L*fr,tq*.45,zq));bump=roll*n1.x;gr=roll*n1.yzw*fr;}
  if(roll<.996){n1=noised(vec3(xs*fr,tq*.35+5.,zq));bump+=(1.-roll)*n1.x;gr+=(1.-roll)*n1.yzw*fr;}
  bump=mix(.5,bump,old);gr=vec3(gr.x,-gr.x*roll*step(CREST,c),gr.z);
  float shut=ss(.35,1.3,post)*(uB2.x>0.?.3:.75),A=.026*L*old*body*mix(seam,1.,ss(.9,1.6,post));N=normalize(mix(N,normalize(vec3(clamp(dx/(.55*L),-.35,1.),.75,0.)),shut)); // small lumps, for the eye only: the large ones are in src/billows.js
  pos+=N*A*(c>TIP&&c<CAVE?0.:(bump-.45)*2.);N=normalize(N-A*1.7*(gr-dot(gr,N)*N));
  bump=mix(bump,.25+.62*lift,.6*ss(.1,.5,post));}
 {float wp=1.5*sqrt(L/10.)*bump;vQ=vec4(sd+wp,xs-wp,roll,pw.x);} // bent by the lumps, which hides the tiling
 // The water behind the face. Where the lip is about to go, a straight ray in leaves the wave on one column and stays inside on the next, and the light through it would end in a hard line. So there it thickens evenly down from the crest, and thins as the throw comes near.
 if(c>CREST&&c<=LAST){float dn=max(0.,j.meta.y*j.amp-pos.y/L),thru=min(2.,mix(3.,9.,ss(.3,.9,j.te))*dn+6.*dn*dn+2.*(1.-ss(-.8,.4,j.te)));aux.y=mix(aux.y,thru,ss(CREST+20.,CREST+40.,c)*max(1.-ss(.1,.5,j.te),ss(CAVE-16.,CAVE-4.,c))*(1.-ss(v.z,v.z+.5,j.te)));}
 vD=clamp((w.w-z)/(.8*L),-1.,1.);vPos=pos;vN=N;vT=T*stretch;vUV=vec4(tex+ext,z,label,pw.y);vS=vec4(c,post,j.te,pos.y/L);vK=vec4(aux.y*L,aux.z,aux.w,body);vF=vec4(max(resid,film),feather,bump,reefOn);
 gl_Position=uVP*vec4(pos,1);}
`;
export const SKY_FN = `
uniform vec3 uSun,uSunCol,uZen,uHor;uniform vec4 uSkyP; // haze cloud land time
vec3 skyBase(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-y*mix(5.5,2.6,uSkyP.x)));float m=max(dot(d,uSun),0.);
 c+=uSunCol*(.22*pow(m,6.)+.38*pow(m,60.))*mix(.6,1.,uSkyP.x);return c;}
vec3 clouds(vec3 d,vec3 c){if(d.y<.015)return c;vec2 p=d.xz/(d.y+.12)*1.15+vec2(uSkyP.w*.004,0.);float n=fbm2(p*1.3),n2=fbm2(p*3.1+9.);
 float k=smoothstep(1.-uSkyP.y,1.45-uSkyP.y,n*1.15+n2*.28)*smoothstep(.015,.16,d.y),m=max(dot(d,uSun),0.);
 vec3 lit=mix(uHor*1.05,uSunCol*.82,.40)+uSunCol*.6*pow(m,8.);return mix(c,mix(lit,uZen*.9+uHor*.25,smoothstep(.45,.95,n)*.55),k*.86);}
vec3 skyFull(vec3 d){return clouds(d,skyBase(d));} // the land in front of it is real: src/coast.js
`;
export const TONE = `
vec3 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
export const SKY_VS = `#version 300 es
in vec2 aP;out vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,1.,1.);}`;
export const SKY_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform mat4 uInv;uniform float uExp;uniform highp sampler2D uEnv;uniform vec3 uDeep,uScat,uFar; // uFar: height of the eye, distance and power of the haze over the water
${NOISE}${SKY_FN}${TONE}${LAYER}
void main(){vec4 a=uInv*vec4(vP,1,1);vec3 d=normalize(a.xyz/a.w);vec3 c=skyFull(d);float m=max(dot(d,uSun),0.);c+=uSunCol*6.*smoothstep(.99990,.99996,m);if(d.y<-.002){float az=atan(d.z,d.x)*.15915494+.5;c=textureLod(uEnv,vec2(az,.50382),1.5).rgb;
 if(uFar.x>0.){vec3 light=mix(uHor,uZen,.45)+uSunCol*(.35+.65*max(uSun.y,0.));float F=.02+.255*pow(1.+d.y,2.62);
  c=mix(mix(uDeep*(.35+light)+uScat*light*.07,textureLod(uEnv,vec2(az,asin(min(-d.y,1.))*.31830989+.5),5.6).rgb,F),c,1.-exp(-pow(uFar.x/-d.y*layer(0.,uFar.x,150.)/uFar.y,uFar.z)));}}
 o=vec4(tone(c),1);}`; // past the end of the water, and where two strips of it do not quite meet: a flat rough sea as WATER_FS would draw it, in the same haze
export const ENV_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;
${NOISE}${SKY_FN}
void main(){float az=vP.x*3.14159265,el=vP.y*1.5707963;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));d.y=abs(d.y);o=vec4(skyFull(d),1);}`;
// Tileable detail: rg = slope, b = height, a = glitter mask
export const DETAIL_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;
float h(float n){return fract(sin(n*91.7)*43758.5453);}
void main(){vec2 p=vP*3.14159265;float H=0.;vec2 g=vec2(0);for(int i=0;i<72;i++){float a=float(i),m=pow(h(a),1.6)*30.+2.,th=(h(a+77.)-.5)*3.6+.3;vec2 k=floor(vec2(cos(th),sin(th))*m+.5);float l=max(length(k),1.);float A=pow(l,-1.35);float ph=dot(k,p)+h(a+13.)*6.283;float s=sin(ph);H+=A*s;g+=A*cos(ph)*k;}
 o=vec4(g*.11+.5,H*.5+.5,1);}`;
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

export const WATER_FS = `#version 300 es
precision highp float;precision highp int;
${WIND_GLSL}
in vec3 vPos;in vec3 vN;in vec3 vT;in vec4 vUV;in vec4 vS;in vec4 vK;in vec4 vF;in vec4 vQ;in float vD;in vec3 vL;in vec4 vC;in vec3 vR;in float vE;in vec3 vG;out vec4 o;
uniform vec4 uRr;                        // ripple tile: cos and sin of the wind over its size, how far it has slid, steepest slope times size
uniform vec4 uBo[2];                     // boils, as in SURFACE
uniform vec4 uSl,uFr;                    // the heavy lip, see src/slab.js, and its torn edge, src/fringe.js
uniform highp sampler2D uEnv,uWake;uniform sampler2D uDet,uFoam,uBil,uRip;uniform vec3 uEye,uSun,uSunCol,uZen,uHor,uDeep,uScat,uAbs;uniform vec4 uM; // murk swash L wind
uniform vec4 uT;                         // time, haze, debug mode, 1 for Nazare's thick white water
uniform float uCurtain;                  // how much the thrown lip is falling water and the face glass (breaks.js)
uniform vec4 uWk;                        // wake patch: x0 z0 1/size on
uniform vec3 uOut;uniform vec4 uThru;    // light on the outside of a landed curtain | what a curtain of usual thickness lets into the tube, glass: how smooth the face is
uniform float uExp;
const float CREST=${f(LM.crest)},TIP=${f(LM.tip)},CAVE=${f(LM.cave)};
${TONE}${FLOOR_GLSL}${HEX_GLSL}${LAYER}
const vec4 HALF=${MEAN.half},FOAM=${MEAN.foam},BIL=${MEAN.billow};
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
${RELIEF_FS}// The relief of whitewater at p from above, from the front and from the side, by the shares s: its height, and in g its slopes in space.
float sides(vec3 p,vec3 x,vec3 y,vec3 s,float k,out vec3 g){float h=0.;g=vec3(0);p*=k;x*=k;y*=k;
 if(s.y>0.){vec4 b=hex(uBil,p.xz+.3,x.xz,y.xz,BIL);h+=s.y*b.b;g.xz+=s.y*(b.xy-.5);}
 if(s.x>0.){vec4 b=hex(uBil,p.yz+.6,x.yz,y.yz,BIL);h+=s.x*b.b;g.yz+=s.x*(b.xy-.5);}
 if(s.z>0.){vec4 b=hex(uBil,p.xy,x.xy,y.xy,BIL);h+=s.z*b.b;g.xy+=s.z*(b.xy-.5);}return h;}
vec3 env(vec3 d,float lod){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod-1.).rgb;}  // the map is 512x256; lods are quoted for 1024x512
vec3 envUp(vec3 d,float lod){vec3 c=env(d,lod);float w=ss(.80,.975,d.y);if(w>0.)c=mix(c,.25*(c+env(vec3(-d.x,d.y,-d.z),lod)+env(vec3(-d.z,d.y,d.x),lod)+env(vec3(d.z,d.y,-d.x),lod)),w);return c;} // straight up all directions meet in one point, but the blurred map has a colour for each: a hard line down a steep face
void main(){
${FRINGE_FS} vec3 gx=dFdx(vPos),gy=dFdy(vPos);vec4 qx=dFdx(vQ),qy=dFdy(vQ);vec2 ux=dFdx(vUV.xy),uy=dFdy(vUV.xy); // gradients taken outside the branches below
 vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec3 N=normalize(vN);
 // relief: short steep waves on the crest and face, see src/relief.js. What a pixel cannot show of them is left as roughness (relo)
 vec2 lx=dFdx(vUV.zy),ly=dFdy(vUV.zy);vec4 re=vec4(0);vec3 Nw=N;float relo=0.;if(vC.x+vC.y>.002){re=relShade(vUV.zy,lx,ly,vC);vec3 g=re.x*vL+re.y*(vec3(0,0,1)-N*N.z);float s0=dot(N,V);N=normalize(N*max(1.+g.y,.2)-g*N.y);if(s0>0.){float s=dot(N,V),k=.3*min(s0,1.);if(s<s0)N=normalize(N+V*(.5*(s+sqrt(s*s+k*k))-s)*ss(s0,s0-.3,s));}relo=(vC.x+vC.y)*ss(.3,4.,max(length(lx),length(ly)));}
 // Winding tells the two sides of the lip apart; billows fold over themselves, so whitewater is always seen from outside.
 bool back=gl_FrontFacing&&vK.w<.02&&vS.x>CREST&&vS.x<176.&&vS.z>-1.;{float s=back?-1.:1.;N=normalize(N+V*s*max(0.,.06-s*dot(N,V)));}
 float lk=1./sqrt(uM.z/10.);vec2 uv=vUV.xy;float t=uT.x,pn=ss(.22,.68,.65*vQ.w+.35*vUV.w);
 // slopes ride with the water, so ripples are drawn up the face. d1: the ripples a board feels, on the label (vUV.z) of a wave and on x between waves. d2, d3: finer still, for the light only
 vec2 r2=vec2(uRr.x*vPos.x+uRr.y*uv.y-uRr.z,uRr.x*uv.y-uRr.y*vPos.x),r2x=dFdx(r2),r2y=dFdy(r2);
 vec3 ck=relCopies(vC.w);vec4 d1=vec4(0);if(vR.z>.005)d1+=vR.z*ripAt(uRip,vUV.zy,lx,ly,ck,HALF);else d1=hex(uRip,r2,r2x,r2y,HALF);if(vR.z>.005&&vR.z<.995)d1+=(1.-vR.z)*hex(uRip,r2,r2x,r2y,HALF);else if(vR.z>=.995)d1/=vR.z;
 vec2 rs1=(d1.xy-.5)*uRr.w;rs1=vec2(uRr.x*rs1.x-uRr.y*rs1.y,uRr.y*rs1.x+uRr.x*rs1.y)*vR.xy;
 vec4 d2=HALF,d3=HALF;float wd=.171*lk;if(max(dot(ux,ux),dot(uy,uy))*wd*wd<1.)d2=evenly(uDet,uv*wd-vec2(.015,.021)*t,ux*wd,uy*wd,HALF,ck,true);float near3=.42*ss(.02,.06,exp(-dist/(12.*uM.z)))*exp(-dist/(12.*uM.z));if(near3>0.)d3=evenly(uDet,uv*.63*lk+vec2(-.05,.03)*t,ux*.63*lk,uy*.63*lk,HALF,ck,false);
 float far=exp(-dist/(55.*uM.z)),calm=1.;vec2 rim=vec2(0);for(int i=0;i<2;i++)if(uBo[i].w>0.){vec2 e=(vPos.xz-uBo[i].xy)/uBo[i].z;float r=length(e)+1e-3;if(r>2.8)continue;calm*=1.-.9*exp(-r*r*r);r-=1.25+.12*sin(atan(e.y,e.x)*3.+t*.4);rim+=normalize(e)*exp(-9.*r*r)*sin(11.*r-3.*t)*uBo[i].w;} // water welling up over the reef is slick, with a ring of small waves pushed up around it
 vec4 air=windOn(vPos.xz); // gusts and whitecaps: src/caps.js
 vec2 sl=rim+calm*rs1+calm*((d2.xy-.5)*.50*far+(d3.xy-.5)*near3)*(.26+.024*uM.w)*air.x*mix(1.,.62,ss(.02,.35,vS.w));
${SLAB_FACE} vec2 wk=vec2(0);float wfoam=0.;
 if(uWk.w>.5){vec2 q=(vUV.zy-uWk.xy)*uWk.z;if(all(greaterThan(q,vec2(.01)))&&all(lessThan(q,vec2(.99)))){vec4 W=texture(uWake,q);float e=1./256.;wk=vec2(texture(uWake,q+vec2(e,0)).x-texture(uWake,q-vec2(e,0)).x,texture(uWake,q+vec2(0,e)).x-texture(uWake,q-vec2(0,e)).x)*uWk.z*128.;wfoam=W.z;}}
 vec3 Tz=normalize(vec3(0,0,1)-N*N.z);vec3 n=normalize(N-(sl.x*relDense(ck)+wk.x)*vT-(sl.y+wk.y)*Tz);
 float NV=dot(n,V);if(back){n=-n;NV=-NV;}if(NV<.05){n=normalize(n+V*(.05-NV));NV=.05;} // a ripple's far side cannot be seen, and its reflection would come from below: thin dark lines
 // sky interval in the section plane -> direct sun, ambient and what a reflected ray sees
 float lo=vK.y,hi=vK.z,ts=atan(uSun.y,uSun.x),w=.16;float sunv=ss(lo-w,lo+w,ts)*(1.-ss(hi-w,hi+w,ts));sunv=mix(sunv,1.,uSun.z*uSun.z*.25);
 float amb=clamp((cos(lo)-cos(hi))*.5,0.,1.);amb=.10+.90*amb;
 vec3 skyA=mix(uHor,uZen,.45)*1.0;
 float NL=dot(n,uSun);
 // ---- body colour
 vec3 bt0=vec3(0);
 float th=max(0.,vK.x+1.5*re.z*vC.z);vec3 trans=exp(-uAbs*th*(1.6+.4*uM.z/10.))*(.24+1.17*d1.b+.35*d2.b)*(1.-.95*roof);
 float vs=max(dot(-V,uSun),0.);
 vec3 light=skyA*amb+uSunCol*sunv*(.35+.65*max(NL,0.));
 float up=ss(-.05,.55,vS.w);
 // ---- light in the tube. It comes through the landed curtain: what falls on the outside, less what the water in the sheet takes. Clear water only bends it, so from inside it is dark; torn up with bubbles it spreads it, so it glows.
 float cv=0.,roofed=0.;if(vS.x>TIP-1.&&vS.x<186.&&vS.y>-.7){float q=(vS.x-TIP)/(CAVE-TIP),sheet=ss(TIP-1.,TIP+2.,vS.x)*(1.-ss(.74,.98,q));
  roofed=max((1.-ss(.2,.75,amb))*(1.-ss(172.,186.,vS.x)),(1.-ss(CAVE+6.,CAVE+16.,vS.x))*ss(-.1,.1,vS.y)*(1.-ss(2.2,3.,vS.y)))*ss(TIP-1.,TIP+2.,vS.x)*ss(-.7,-.1,vS.y);cv=roofed*ss(-.15,.25,vS.y);light+=uThru.rgb*cv*.7;bt0=uOut*exp(-uAbs*th*1.7)*sheet*(.05+.95*ss(0.,.8,vS.y+.38-.9*q))*(.72+.5*d2.b);}
 // ---- the bottom: light goes down to it and back up, and is lost exponentially along both ways. What the water itself sends back grows with the same path.
 vec3 bt=vec3(0),deep=vec3(1);float over=ss(CREST-4.,TIP,vS.x)*(1.-ss(CAVE,CAVE+5.,vS.x))*ss(-1.2,0.,vS.z)*(1.-ss(1.5,3.,vS.y)),see=(1.-over)*(1.-.75*up)*(1.-ss(0.,400.,floorPast(floorMap(vPos.xz)))),depth=vPos.y-floorBroad(floorMap(vPos.xz)).x; // over: the lip has air under it
 {vec3 K=uAbs+uM.x;float mv=sqrt(1.-(1.-V.y*V.y)*.5625),way=1./mv+1./sqrt(1.-(1.-uSun.y*uSun.y)*.5625);
  if(see>.02&&K.g*depth*way<5.5){float lod=log2(max(length(gx.xz),length(gy.xz))+1e-4);vec2 q=vPos.xz-(V.xz*.75/mv-n.xz*.3)*max(depth,0.);vec4 g=floorRead(q,lod); // where the bent line of sight meets the bottom
   depth=max(vPos.y-g.x,.02);vec3 path=exp(-K*depth*way);float bow=(d2.b-.5)*2.+(d1.b-.5)*1.5+(d3.b-.5)*near3*2.8,play=1.+(.9*exp(-4.*bow*bow)+1.2*exp(-45.*bow*bow)-.7)*.42*sunv*ss(0.,1.2,depth)*exp(-.22*depth-1.6*max(lod+3.,0.)); // a net of light where the ripples gather it, softer with depth
   bt=floorAlbedo(g,q,lod)*path*light*play*see;deep=1.-path*see;}}
 vec3 body=(uDeep*(.35+light)+uScat*light*(.07+.40*up*(1.-n.y*.6)))*deep;
 body+=uScat*2.1*trans*(skyA*.42+uSunCol*(.14+.62*pow(vs,3.)))*(.3+.7*ss(.0,.5,vS.w))*mix(1.,mix(.4,1.,ss(-.2,.5,dot(-V,uSun))),1.-ss(.3,.8,vS.z)); // before the throw it needs the sun behind the wave
 body*=(1.-.72*roof)*(1.-.35*shade)*max(0.,1.+streak);body+=bt+bt0;
 body=mix(body,(uScat*1.5+vec3(.05,.07,.07))*light,.42*ss(.05,.8,vF.x)*pn);
 // ---- the thrown curtain: pale and clear at the top, falling water in upright streaks further down, white at its torn edge. The face behind it is dark glass. docs/SPIT.md
 float cu=uCurtain>0.?uCurtain*ss(CREST,CREST+12.,vS.x)*(1.-ss(TIP+4.,TIP+12.,vS.x))*ss(-.4,.3,vS.z)*(1.-ss(1.2,2.4,vS.y)):0.,fall=ss(CREST+4.,TIP-2.,vS.x);
 if(cu>.004){float l=dot(body,vec3(.25,.45,.30));body=mix(body,vec3(.88,1.05,1.07)*l*1.45,.62*cu);}
 // ---- reflection
 vec3 R=reflect(-V,n),Rb=reflect(-V,normalize(mix(Nw*(back?-1.:1.),n,mix(.3,.1,ss(0.,.1,vC.x+vC.y)))));float tr=atan(Rb.y,Rb.x);if(tr<-1.5708)tr+=6.28319; // what hides the sky is the wave, not the next ripple, which mirrors the sky itself
 float ro=ss(lo-.24,lo+.02,tr)*(1.-ss(hi-.02,hi+.24,tr));ro=mix(1.,ro,ss(.12,.75,length(Rb.xy))*.9*(1.-ss(8.,25.,dist/uM.z)));
 float sig=mix(.13,.24,clamp(dist/(28.*uM.z),0.,1.))+.004*uM.w+clamp(.05*(air.x-1.),-.04,.05)+.35*relo;vec3 nf=normalize(mix(N*(back?-1.:1.),n,.65));float F=.02+.98*pow(1.-clamp(dot(nf,V),0.,1.),5.*exp(-2.69*sig))/(1.+22.7*pow(sig,1.5));
 vec3 Re=normalize(R+uThru.w*2.5*sig*pow(1.-clamp(dot(nf,V),0.,1.),2.)*nf); // at a glancing look the ripples seen are those leaning to the eye, and they mirror higher, darker sky
 vec3 rs=envUp(vec3(Re.x,abs(Re.y)+.01,Re.z),4.7+.9*clamp(dist/(30.*uM.z),0.,1.));if(R.y<0.)rs=mix(rs,uDeep*2.+uScat*.4*light,ss(0.,-.25,R.y));
 ro*=1.-roofed*ss(-.85,.15,R.z*vD);vec3 inner=mix(uScat*(.55*skyA+.5*uSunCol*trans)+uDeep,uDeep+uThru.rgb*(.10+.12*ss(-.2,.7,R.x)+.4*cv),roofed);vec3 refl=mix(inner,rs,ro)*(1.-.62*shade)*(1.-.6*roof)*max(0.,1.+streak);
 vec3 H=normalize(uSun+V);float rough=mix(.055,.16,clamp(dist/(40.*uM.z),0.,1.))+.3*relo,a2=rough*rough,nh=max(dot(n,H),0.),dg=nh*nh*(a2-1.)+1.;float spec=a2/(3.14159*dg*dg)*.25*(.02+.98*pow(1.-max(dot(V,H),0.),5.))*max(NL,0.)*sunv;
 vec3 c=mix(body,refl,F)+uSunCol*min(spec*3.,6.);
 // ---- foam
 float fk=lk*.055,fl=.055*mix(lk,1.,.75),face=ss(CREST-2.,TIP+6.,vS.x)*(1.-ss(150.,190.,vS.x))*ss(-3.,-.6,vS.z);vec4 f1=vec4(0),f2=f1,f3=f1; // turned off the axes of the wave and warped by the slow noise, or the tile repeats in rows
 vec2 fc1=mat2(.84,.54,-.54,.84)*uv*fl+.02*(d2.xy-.5)+uM.z*vec2(.029*vQ.w,.017*vUV.w),fx=dFdx(fc1),fy=dFdy(fc1);
 float tear=vC.x+vC.y>.002?spillAt(vUV.zy+2.4*(d2.xy-.5)+.8*(d3.xy-.5)):0.; // lumps that spill: src/relief.js
 float shore=uM.y*ss(.75,.05,depth+.22*sin(t*.9+7.*d2.b+.13*vPos.z))*ss(-.6,.1,depth+.5);bool foamy=vF.x>.004||vF.y>.021||vE>0.||wfoam>0.||shore>.004||air.y>.03||air.z>.03||tear>.03||cu>.004; // water washing round rocks and up the sand
 if(foamy||(face>0.&&(vF.x>0.||uT.w>.5))){f1=hex(uFoam,fc1,fx,fy,FOAM);}
 if(foamy)f2=hex(uFoam,uv.yx*fl*2.7+.4,ux.yx*fl*2.7,uy.yx*fl*2.7,FOAM);
 if(foamy||face>0.&&uT.w>.5)f3=textureGrad(uFoam,uv*fl*9.,ux*fl*9.,uy*fl*9.);
 float lace=clamp(f1.r*.72+f2.r*.34*f1.b+.08*f3.g,0.,1.);float D=max(clamp(vF.x*(.9+.25*uT.w)*(.62+.55*f1.b)*mix(.16,1.12,pn),0.,1.),shore*(.45+.5*f1.b));air.yzw*=(1.-.9*ss(-4.,-1.5,vS.z)*vR.z*ss(CREST-10.,CREST,vS.x))*ss(.8,2.5,depth); // none on a face about to throw, or in the shallows
 float foam=ss(1.02-D,1.30-D*.85,lace+.12)*ss(0.,.12,D);
 if(vF.y>.021){vec2 q=vUV.yx/uM.z,ex=ux.yx/uM.z,ey=uy.yx/uM.z;const vec2 a=vec2(.7,.30),b=vec2(2.1,.75); // the lip: torn foam stretched along the throw
  foam=max(foam,.95*ss(0.,.34,min(vF.y,1.)*(uSl.x>0.?1.42:.82)-1.+hex(uFoam,q*a+.1,ex*a,ey*a,FOAM).a*.55+hex(uFoam,q*b+.4,ex*b,ey*b,FOAM).r*.55+(f3.r-.3)*.35));
  if(vF.y>.9){const vec2 e=vec2(3.7,.09),g=vec2(1.6,.05);float w=clamp((vF.y-1.)*2.5,0.,1.),s=hex(uFoam,q*e+.7,ex*e,ey*e,FOAM).a*.55+hex(uFoam,q*g+.4,ex*g,ey*g,FOAM).a*.55;foam=mix(foam,mix(.36,.97,ss(.43,.66,s*.8+w*.58-.14)),ss(.95,1.12,vF.y));}} // Nazare's curtain: a veil of broken water all over, streaked, white at the top and along the torn edge
 if(cu>.004){vec2 q=vUV.yx/uM.z,ex=ux.yx/uM.z,ey=uy.yx/uM.z;const vec2 a=vec2(.55,.045),b=vec2(1.7,.12),d=vec2(4.6,.42);float s=hex(uFoam,q*a+.3,ex*a,ey*a,FOAM).a*.50+hex(uFoam,q*b+.7,ex*b,ey*b,FOAM).a*.55+textureGrad(uFoam,q*d,ex*d,ey*d).a*.35-.80;
  foam=max(foam,cu*(.18*(1.-fall)+.46*ss(-.06,.26,s)*ss(-.2,.35,fall)+.62*ss(.52-.62*fall*fall,.80-.55*fall*fall,s+.38*fall)));}
${SLAB_LIP}${CURTAIN_LIP} if(vE>.0)foam=max(foam,mix(.80,.98,f2.a)*ss(.0,.3,vE+.9*(f2.a-.5))*ss(-.02,.12,vS.z)); // what is torn off is white
 foam=max(foam,ss(.25,.8,wfoam*(.5+f2.r)));if(air.y+air.z>.03){float th=1.-.72*air.y,far=ss(120.,600.,dist);foam=max(foam,max(mix(ss(th-.14,th+.26,lace)*ss(0.,.12,air.y)*mix(.34,.80,air.y*air.y),air.y*.55,far),mix(ss(.35,.80,air.z*1.1+.9*(lace-.55)),air.z*.8,far)));}if(tear>.03){float th=1.05-1.15*tear;foam=max(foam,.97*ss(th-.1,th+.22,.45*f1.r+.4*f2.r+.3*f3.r));}foam=max(foam,air.w);
 // old foam on the face, carried by the water
 vec2 sc=vec2(uv.x*fk*.22+.1*d2.x,uv.y*fk*.83+.12*d2.b),sx=dFdx(sc),sy=dFdy(sc);
 if(face>0.&&uThru.w>.5){vec2 q=vec2(uv.x*fk*.13,uv.y*fk*6.2),e=vec2(fk*.13,fk*6.2);float l=hex(uFoam,q,ux*e,uy*e,FOAM).a;c*=1.+face*far*(.36*l-.17);foam=max(foam,(.02+.30*D+.10*vF.w)*face*ss(.62,1.05,l+.30*D));} // smooth water: fine lines drawn up from the trough, light and dark, hardly any foam
 else if(face>0.){float A;if(uT.w>.5){float s1=hex(uFoam,sc,sx,sy,FOAM).b*(.2+.9*d2.b)*.60+ss(.42,1.,f1.r)*.95;A=(.05+.30*D+.10*vF.w)*ss(.42,1.1,s1+.30*D+.35*(f3.r-.3))*(.55+.9*f3.r);}else A=(.12+.40*D+.10*vF.w)*faceFoam(uv,ux,uy,fk,ck,d2.b,D);foam=max(foam,A*face*(1.-.85*uCurtain));}
 // Whitewater: one read per scale in the roller frame, one in still water, and both only where they meet.
 float body2=vK.w,hgt=0.,thick=0.,crag=1.,b1=0.,b2=0.;vec3 G1=vec3(0),G2=G1;
 if(body2>.02){float ka=fk*1.5,kc=ka*2.9,run=.5*sqrt(9.81*uM.z)*t;vec3 s=pow(abs(normalize(vG)),vec3(5));s=max(s/(s.x+s.y+s.z)-.08,0.);s/=s.x+s.y+s.z; // read from the three sides, or steep lumps would draw the tile out into streaks. The water runs forward with the wave (.72 sqrt(gL)) and .5 sqrt(gL) faster, and down the front at that
  if(vQ.z>.02){vec3 p=vec3(vQ.y-2.44*run,vPos.y+run,uv.y),x=vec3(qx.y,gx.y,ux.y),y=vec3(qy.y,gy.y,uy.y);b1=vQ.z*sides(p,x,y,s,ka,G1);b2=vQ.z*sides(p+3.,x,y,s,kc,G2);G1*=vQ.z;G2*=vQ.z;}
  if(vQ.z<.98){vec3 p=vec3(vQ.y,vPos.y,uv.y),x=vec3(qx.y,gx.y,ux.y),y=vec3(qy.y,gy.y,uy.y),a,b;b1+=(1.-vQ.z)*sides(p+5.,x,y,s,ka,a);b2+=(1.-vQ.z)*sides(p+9.,x,y,s,kc,b);G1+=(1.-vQ.z)*a;G2+=(1.-vQ.z)*b;}
  crag=(.45+.55*ss(.16,.66,b1))*(.35+.65*ss(.12,.62,b2));
  hgt=clamp((vF.z*.36+b1*.40+b2*.24-.28)*2.,0.,1.);thick=ss(1.02-body2*1.35,1.28-body2*1.35,hgt);G1=(G1*ka+G2*kc*.40)*50.;}
 if(veil>0.){float w=ss(.2,.8,f1.b);vec3 g=(uScat*vec3(3.6,2.6,2.4)+.008)*exp(-uAbs*(.4+1.6*w))*(skyA*.75+uSunCol*(.35+1.1*vs*vs))*(.72+.5*d2.b);c=mix(c,g+refl*F*.5,.85*veil);}
 float all=max(foam,thick);
 if(all>.004){
  vec3 Nb=N*(back?-1.:1.),Ts=normalize(vT-Nb*dot(vT,Nb)+vec3(1e-5,0,0)),Zs=normalize(vec3(0,0,1)-Nb*Nb.z);vec3 fn=normalize(Nb-(G1-Nb*dot(G1,Nb))*uM.z*mix(.024,.018,uT.w)*thick-(lb.y*Ts+lb.x*Zs));
  float sl2=dot(fn,uSun),fd2=ss(-.45,1.,sl2),ao=mix(1.,mix(mix(.40,.60,uT.w),1.08,crag),thick)*(.36+.64*lb.z),low=mix(1.,(.46+.54*ss(-.02,.36,vS.w+.3*(vF.z-.4)))*(.70+.40*ss(.1,.7,vF.z)),uT.w*thick*ss(.1,.6,vS.y)); // Nazare: the lit side of the wall is its top and the heads of the lumps; below and between them it is in blue-grey shade
  float lipf=ss(.05,.4,vF.y),inn=uSl.x>0.?0.:lipf*max(back?1.:0.,ss(TIP,TIP+2.,vS.x))*(1.-ss(.3,1.,vS.y)),ambF=mix(amb,max(amb,.62),ss(.0,.5,vS.y));ambF=mix(mix(ambF,.25*amb,cv),mix(1.15,.34+.50*(1.-rq),inn),max(lipf,.45*uT.w*thick));vec3 wet=mix(uScat*.9+vec3(.42,.50,.52),vec3(.92,.94,.95),mix(1.,ss(-.75,.45,hgt),thick)); // hollows show the water between the bubbles
  vec3 fc=wet*(skyA*(uSl.x>0.?mix(mix(vec3(2.55,2.4,2.2),vec3(2.6,2.42,2.16),thick),vec3(1.5),lipf):vec3(1.10))*ambF*(.55+.45*fn.y)*ao+uSunCol*sunv*(1.-cv)*.88*fd2*mix(1.,mix(.25,1.22,crag),thick)*(.36+.64*lb.z)*low+uThru.rgb*cv*(1.+.9*ao))*mix(1.,low,.5)+uScat*.14*light+lipf*uSunCol*(.05+.05*uT.w+.16*mix(f3.g,f2.a,inn))+uT.w*thick*low*uSunCol*(.10+.07*hgt);
  fc=mix(fc,dot(fc,vec3(.3,.5,.2))*vec3(.86,.99,1.06)*(.70+.45*lb.z)+uScat*.35*light*lb.z+uSunCol*(1.-rq)*(.05+.22*pow(vs,3.)),inn); if(mass>0.)fc=mix(fc,dot(fc,vec3(.3,.5,.2))*vec3(1.12,1.14,1.14),.75*mass*(1.-inn)); // the side turned to the tube: in shade, lit by water, and through where it is thin
  if(uSl.x>0.)fc=mix(fc,env(-V,3.),.55*lipf*pow(1.-clamp(abs(dot(Nb,V)),0.,1.),3.));
  c=mix(c,fc,all*mix((.52+.42*f2.r)*(1.-.28*uT.w*(1.-lipf)),.985,max(thick,uSl.x>0.?lipf:max(mass,.9*inn))));}
 float fog=1.-exp(-pow(dist*layer(0.,uEye.y,150.)/(uM.z*mix(260.,105.,uT.y)),1.35));vec3 fd=normalize(vec3(-V.x,.012,-V.z));c=mix(c,env(fd,2.5),clamp(fog,0.,1.));
 if(uT.z>.5){vec3 q=vec3(.12);if(uT.z<1.5)q=vS.y>0.?mix(vec3(.95,.93,.85),vec3(.75,.35,.2),ss(0.,8.,vS.y)):(vS.z>0.?vec3(.1,.85,.65):mix(vec3(.05,.12,.3),vec3(.1,.5,.8),ss(-6.,0.,vS.z)));
  else if(uT.z<2.5){vec2 g=abs(fract(uv/(.25*uM.z))-.5);q=mix(vec3(.05,.3,.45),vec3(.95),ss(.44,.48,max(g.x,g.y)));}
  else q=vec3(1.-clamp(th/(.6*uM.z),0.,1.),amb,sunv);c=q*(.45+.65*max(n.y*.5+.5,0.));}
 if(uT.z<-1.5)c=uT.z>-2.5?vec3(F):uT.z>-3.5?vec3(ro):uT.z>-4.5?rs*.8:body*2.;
 o=vec4(tone(c),cover);}`;

// Spray is stateless too: every particle's launch time and launch point come from the same break clock.
export const SPRAY_VS = `#version 300 es
${SURFACE}
${NOISE}
in vec2 aQ;uniform mat4 uVP;uniform vec3 uRight,uUp,uEye;uniform vec4 uP;uniform vec2 uAir; // z0 z1 wind count | wind out to sea and along the shore, m/s
uniform float uBurst; // how much of the landing goes up to crest height in lumps (breaks.js)
uniform vec4 uK; // first id, first z cell, ids per cell, kind selector
out vec4 vQ;out vec4 vC;
void main(){
 float id=float(gl_InstanceID)+uK.x,s=id*1.37+uV[1].w*17.13;vec4 h=vec4(h11(s),h11(s+1.7),h11(s+3.1),h11(s+5.3)),g=vec4(h11(s+7.7),h11(s+9.1),h11(s+11.9),h11(s+13.3));
 vec4 w=uW[1],v=uV[1];float L=w.y,z=mix(uP.x,uP.y,(uK.y+floor((float(gl_InstanceID)+.5)/uK.z)+h.x)/32.),kind=uK.w,sp=sqrt(9.81*L);
 vec4 save=w;J j=clockLite(1,z);gl_Position=vec4(2,2,2,1);vQ=vec4(0);vC=vec4(0);
 if(j.open>.42||abs(j.amp)<.01)return;
 float te;int col;vec3 v0;float life,size,al,drag,crisp=0.,fwd=0.;bool thread=false,torn=false; // torn: rags and drops that fly off the heads of the lumps of whitewater (src/billows.js) while the wall is young; thread: drops torn off the rim of a heavy lip, falling with it
 float hw=uAir.x;
 if(kind<.34){te=mix(-.35,v.z*1.05,g.x);col=int(TIP)-2;v0=vec3(-.20*sp-hw*.55,(.18+.38*h.y)*sp,(g.y-.5)*.12*sp)*1.;life=1.1+1.6*h.z;size=.022+.075*h.z*h.z;al=.42*(.45+uP.z/11.);drag=1.3;size*=.5;crisp=.35;if(uB2.x>0.){size=.05+.10*h.z*h.z;al*=.30;}if(uSl.x>0.&&g.w<.55){thread=true;te=mix(-.05,v.z,g.x);col=int(TIP)-3+int(4.*g.z);v0=(vec3(h.y,h.z,g.y)-vec3(.45,.6,.5))*.14*sp;size=.010+.030*h.w*h.w;al=.9;drag=.35;life=.45+.7*g.z;crisp=1.;}} // single drops: the body of it is src/veil.glsl.js
 else if(kind<.74){ // landing: a third goes up as a tall curtain just after touchdown, the rest is thrown ahead; both leave from in front of the contact line
  float burst=.40+1.15*vn2(vec2(z*2.6/L,v.y+9.));bool up=g.y<(uSl.x>0.?.64:.40);te=v.z+mix(-.04,up?(uSl.x>0.?.95:.45):1.4,g.x*g.x);col=int(CAVE)+19+int(6.*h.w*h.w);
  v0=up?vec3((.10+.40*h.y)*sp,(.45+.85*h.z)*sp*burst,(g.w-.5)*.30*sp):vec3((.10+.85*h.y)*sp,(.25+1.05*h.z*h.z)*sp*burst,(g.w-.5)*.5*sp);
  life=(up?.9:.7)+1.1*g.z;size=up?.030+.050*h.w*h.w:.010+.040*h.w*h.w;al=up?.80:.90;drag=up?1.:.5;crisp=up?.45:1.;if(uSl.x>0.&&up){size*=2.3;al=.95;v0.xy*=g.y<.3?vec2(1.5,1.05):vec2(1.3,.62);} // heavy lip: half of what goes up stays low and thick and closes the gap between the curtain and the splash
  if(uB2.x>0.){size*=up?1.9:1.4;al*=up?.7:.6;crisp*=.4;v0.y*=.85;} // Nazare's is a mist from this far away, not single drops
  if(uBurst>0.&&g.y<.24){float lump=vn2(vec2(z*2.2/L,v.y+23.+te*.8));te=v.z+.02+.95*g.x*(1.-.6*min(1.,uBw.z));v0=vec3((.75+.35*h.y)*sp,(.55+.55*h.z+.55*lump)*sp*uBurst*(1.-.5*min(1.,uBw.z)),(g.w-.5)*.35*sp);life=(1.5+.7*g.z)*(1.-.4*min(1.,uBw.z));size=(.085+.060*h.w)*(.7+.6*lump)*pow(15000./uP.w,.25);al=1.5*ss(.2,.45,lump);drag=1.3;crisp=.3;fwd=.45;} // the body of the burst: big soft lumps that run on with the wave
  else if(uBurst>0.&&g.y<.72){float lump=vn2(vec2(z*3.4/L,v.y+23.+te*.8));up=true;te=v.z+.05+1.15*g.x;v0=vec3((.12+.50*h.y)*sp,(.55+.42*h.z+.40*lump*lump)*sp*uBurst,(g.w-.5)*.25*sp);life=1.+.7*g.z;size=(.010+.030*h.w*h.w)*(.7+.6*lump);al=.9*ss(.15,.5,lump);drag=.6;crisp=1.;}}
 else{te=v.z+mix(1.,7.5,g.x);col=int(mix(CREST,TIP,g.y));v0=vec3((.45+.55*h.y)*sp,(.12+.40*h.z*h.z)*sp,(g.w-.5)*.4*sp);life=.5+.9*g.z;size=.016+.045*g.w*g.w;al=.50;drag=.7;crisp=.6;if(uB2.x>0.){v0.y*=.45;al=.25;if(h.w<.6&&te<v.z+2.6){col=int(CAVE)+20+int(14.*g.y);v0=vec3((.75+.55*h.y)*sp,(.05+.35*h.z*h.z)*sp,(g.w-.5)*.6*sp);size=.035+.05*g.w;al=.34;crisp=.2;drag=1.1;}}} // Nazare: mist thrown ahead of the front of the wall
 if(uBw.x>.07&&kind>.34&&kind<.74&&g.y>(uB2.x>0.||uBw.z>0.?.4:.72)){float n=floor(j.tau/.85+g.x);te=(n-g.x)*.85;if(te<v.z+.12||te>v.z+3.4)return;torn=true;vec4 q=vec4(h11(s+n*3.7+1.),h11(s+n*5.3+2.),h11(s+n*7.9+3.),h11(s+n*9.1+4.));
  float a=te-v.z,k=uB2.x>0.||uBw.z>0.?ss(1.7,2.8,a):.45+.55*ss(1.,1.8,a);col=q.x<k?int(CREST)-4+int(15.*q.y):int(mix(152.,157.,clamp(a-.3,0.,1.))+4.*q.y-1.);v0=vec3((.10+.40*h.y)*sp,(.10+.42*q.z*q.z)*sp,(g.w-.5)*.35*sp);life=.55+.25*q.w;size=.016+.052*q.w*q.w;al=1.25;drag=1.1;crisp=.85;if(q.w<.8){v0*=vec3(.8,.36,.6);size=.016+.036*h.z;al=1.7;crisp=.15;}} // From the top of the wall, which is its splash at first and the old crest later. Launched again as soon as they are down, so few are enough
 float tauNow=j.tau,age=(tauNow-te)*w.z;life*=sqrt(L/10.);if(age<0.||age>life*(fwd>0.?.72:1.)||uKind[1].z<2.&&te>uKind[1].z)return; // a wave that only caps never throws the rest
 float row=rowOf(te,v.z);vec4 a=atlas0(col,row,j.m);float xm=blendXY(META,row,j.m).x;
 vec3 p0=vec3(j.xr+L*(xm+a.x),L*j.amp*a.y,z);if(thread)p0.xy+=normalize(a.zw+1e-4)*L*.10*g.y;if(torn){J b=j;b.te=te;b.row=row;b.crest=j.xr+L*xm;b.meta.yzw=vec3(blendXY(META,row,j.m).y,blendUV(META,row,j.m));vec3 m=billows(b,float(col),p0.xy,z,vec2(1,0),tauNow-te);p0.y+=max(m.x,0.);al*=uB2.x>0.?ss(.22*L,.42*L,p0.y):ss(.09*L,.2*L,p0.y);}
 v0.xy+=a.zw*sp*(thread?vec2(1):vec2(.55,kind<.34?.2:.0));
 float k=drag/sqrt(L/10.),ek=exp(-k*age),e=(1.-ek)/k;vec3 vt=vec3(fwd*sp-hw*.8*(1.-fwd),-9.81/k*.55,uAir.y*.8);if(kind<.34)vt.y=-.9;vec3 p=p0+vt*age+(v0-vt)*e,vel=vt+(v0-vt)*ek;
 float q=age/life;al*=1.-ss(.45,.72,q)*step(.01,fwd);float r=L*size*pow(L/10.,-.2)*(.55+1.9*q)*1.15;p.y+=(thread?0.:crisp)*.6*r;if(p.y<-.5*r)return;
 float near=ss(.6*r,3.*r,length(p-uEye));vC=vec4(al*ss(0.,torn?.25:.07+.5*fwd,q)*(1.-q)*(torn?1.:1.-q)*(1.-ss(.1,.42,j.open))*near,h.y,g.z,.62+.38*ss(0.,.35*L,p.y));if(torn){vC.w=-.93*vC.w;p+=normalize(uEye-p)*(1.4*r+.025*L);} // below 0: rags of foam, never more than opaque, and drawn a little nearer so that they lie across the edge of the wall instead of behind it
 if(vC.x<.004)return;
 vec2 d=vec2(dot(vel,uRight),dot(vel,uUp));float vl=length(d),an=h.z*6.28+q*1.5;vec2 ax=mix(vec2(cos(an),sin(an)),d/max(vl,.01),step(.01,crisp));float st=1.+crisp*.9*ss(.05,.6,vl/sp); // thrown water draws out along its path
 vec2 c=(ax*aQ.x*st+vec2(-ax.y,ax.x)*aQ.y/sqrt(st))*r;p+=uRight*c.x+uUp*c.y;vQ=vec4(aQ,crisp,crisp>0.?p.y/r:9.);gl_Position=uVP*vec4(p,1);}`;
export const SPRAY_FS = `#version 300 es
precision highp float;in vec4 vQ;in vec4 vC;out vec4 o;uniform sampler2D uFoam;uniform vec3 uSunCol,uZen,uHor;uniform float uExp;
${TONE}
void main(){float r=dot(vQ.xy,vQ.xy);if(r>1.)discard;vec4 n=texture(uFoam,vQ.xy*mix(.085,.12,vQ.z)+vC.yz*7.);
 float m=(1.-r)*(.15+1.25*n.a*n.a+.5*n.r)-.12,a=vC.x*mix(smoothstep(0.,.85,m),(1.-r)*sqrt(1.-r)*mix(.22,1.25,smoothstep(.35,.80,n.g*.65+n.a*.45-.25*r))*smoothstep(.08,.55,n.a*.8+n.r*.4),vQ.z)*smoothstep(-.1,.7,vQ.w); // the last factor hides the straight cut at the waterline
 vec3 c=mix(uHor,uZen,.35)*(.72+.34*n.a)+uSunCol*.62*(.50+.5*n.a+.2*vQ.y);if(vC.w<0.){vec4 q=texture(uFoam,vQ.xy*.19+vC.zy*5.);a=min(.92,vC.x*smoothstep(.10,.80,(1.-r)*(1.5*q.a*q.a+1.1*q.r+.7*n.a)-.30));}o=vec4(tone(c*abs(vC.w))*a,a);}`;
export const WAKE_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform highp sampler2D uPrev;uniform vec4 uHit;uniform vec4 uShift; // uv, radius, strength
void main(){vec2 u=vP*.5+.5+uShift.xy;float e=1./256.;vec4 c=texture(uPrev,u);if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))c=vec4(0);
 float l=texture(uPrev,u+vec2(e,0)).x+texture(uPrev,u-vec2(e,0)).x+texture(uPrev,u+vec2(0,e)).x+texture(uPrev,u-vec2(0,e)).x;
 float v=(c.y+(l*.25-c.x)*1.1)*.985,h=(c.x+v)*.994;vec2 b=vP*.5+.5;vec2 d=(b-uHit.xy)/uHit.z;float g=exp(-dot(d,d));h-=uHit.w*g*.5;float f=c.z*.992+abs(uHit.w)*g*1.4;
 float m=smoothstep(0.,.06,min(min(b.x,1.-b.x),min(b.y,1.-b.y)));o=vec4(h*m,v*m,min(f,1.4)*m,0);}`;
// Reads every output of the water's vertex shader and does nothing else: what is left of the cost is the shape. The inputs are copied from that shader so the two always fit.
export const FLAT_FS = (() => { const v = [...WATER_VS.matchAll(/out (vec[234]) (v\w+);/g)]; return `#version 300 es
precision highp float;${v.map(m => `in ${m[1]} ${m[2]};`).join('')}out vec4 o;void main(){o=vec4(fract(${v.map(m => m[2] + '.x').join('+')}),0.,0.,1.);}`; })();
