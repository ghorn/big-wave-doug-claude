import { BEND } from './field.js'; import { COLS, WIDTH, META, ROWS, ROW_V, ROW_T, LM, C0, T_PRE, T_POST, POST_K, SETTLE, WRAP } from './layout.js'; import { CAP, RIPPLES, TILE } from './rough.js'; import { FLOOR_GLSL } from './floor.glsl.js';
const f = x => Number.isInteger(x) ? x + '.0' : String(x);
export const RIP_B = 0.45; // height of the ripple tile as stored
export const GRID = [.55, .45, 6500]; // alongshore rows: linear, cubic (denser at the pocket) and the skirt out to the horizon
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
uniform highp usampler2DArray uA0,uA1;   // X Y u v | label thickness skyLo skyHi, already blended for each wave
uniform vec4 uQ[4];                      // lo,scale of uA0 then uA1
uniform vec4 uB0;                        // - back peakWidth -
uniform vec4 uB1;                        // - channel wrap C
uniform vec4 uB2;                        // wedge wedgeWidth layerA layerB
uniform vec4 uRx[2],uRz[2],uRa[2],uRp[2]; // chop: kx, kz, height and phase of eight waves
uniform vec4 uRg;                        // sum of their slopes, share of it along x, gain on the face, ripple height
uniform float uRb;                       // strongest ripples allowed
uniform vec4 uSh[2];                     // shelf: A z0 l0 half | m tread riser
uniform vec4 uBo[2];                     // boils: x z radius height now
uniform vec4 uB4;                        // surge: hold rate last (0: none) edge
uniform vec3 uB6;                        // where it slows: e0 ea eb
uniform vec3 uB5;                        // beach: x z-slope on
uniform vec4 uW[3];                      // prev,self,next: t-T, L, tu, zp
uniform vec4 uV[3];                      // m seed td index
uniform vec4 uKind[3];                   // tan dx limit fast: how this wave breaks, see src/kinds.js
uniform vec4 uRide[3];                   // dir reach after wedge
const float BEND2=${f(BEND * BEND)};const int META=${META};const float CREST=${f(LM.crest)},TIP=${f(LM.tip)},CAVE=${f(LM.cave)},TOE=${f(LM.toe)},LAST=${f(COLS - 1)};
struct J{float te,tau,xr,shift,amp,open,push,life,row,crest,front,rear;vec4 meta;};
struct Prev{float crest,xr,open,te,foam;};
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float softmin(float a,float b,float k){float d=abs(a-b)/k;return min(a,b)-k*log(1.+exp(-d));}
float rowOf(float t,float td){
 float r;if(t<=0.)r=${f(ROW_V)}*max(0.,1.+t/${f(T_PRE)});
 else if(t<=td)r=${f(ROW_V)}+${f(ROW_T - ROW_V)}*t/td;
 else r=${f(ROW_T)}+${f(ROWS - 1 - ROW_T)}*log(1.+${f(POST_K)}*min(1.,(t-td)/${f(T_POST)}))/${Math.log(1 + POST_K).toFixed(9)};
 return clamp(r,0.,${f(ROWS - 1.001)});}
vec4 atlas0(int col,float row,float layer){int r=int(row),a=int(layer);float q=row-float(r);return uQ[0]+uQ[1]*mix(vec4(texelFetch(uA0,ivec3(col,r,a),0)),vec4(texelFetch(uA0,ivec3(col,r+1,a),0)),q);}
vec4 atlas1(int col,float row,float layer){int r=int(row),a=int(layer);float q=row-float(r);return uQ[2]+uQ[3]*mix(vec4(texelFetch(uA1,ivec3(col,r,a),0)),vec4(texelFetch(uA1,ivec3(col,r+1,a),0)),q);}
J clockLite(int k,float z){ // everything that needs no texture
 vec4 w=uW[k],v=uV[k],q=uKind[k],r=uRide[k];J j;float zr=r.x*(z-w.w),pw=uB0.z,d=sqrt(zr*zr+pw*pw)-pw,u=d-q.w;
 float xr=(d+(r.z-1.)*.5*(u+sqrt(u*u+BEND2)+q.w-sqrt(q.w*q.w+BEND2)))*(zr>=0.?1.:uB0.y)*q.x;
 float n=.5*sin(z/61.+v.y*1.7)+.3*sin(z/23.+v.y*2.9)+.2*sin(z/9.1+v.y*4.3);
 j.tau=(w.x-xr/uB1.w)/w.z+.22*n;
 j.open=ss(r.y-uB1.y,r.y+uB1.y,zr>=0.?zr:-zr*(.55+.45*uB0.y));
 j.te=softmin(j.tau,mix(q.z<2.?mix(q.z,-1.5,ss(q.z+.8,q.z+4.,j.tau)):q.z,-1.5,sqrt(j.open)),.35);
 float a=1.-ss(mix(10.,6.,j.open),mix(14.,9.,j.open),j.tau),life=a;j.push=a; // see WaveField.life()
 if(uB4.z>0.){float s=(j.tau-softmin(j.tau,uB4.x,.35))*w.z,p=pow(max(0.,1.-s/uB4.z),.6),keep=a+(q.z<2.?0.:1.-a)*(1.-ss(uB4.w,uB4.w+70.,z))*(1.-ss(.02,.4,j.open));j.push=keep*p;life=keep*p*p;}
 float g=zr/uB2.y,wedge=uB2.x>0.?1.+uB2.x*r.w*(exp(-g*g)-1.):1.;
 j.xr=xr+q.y-uB1.z*z*z/(1.+z*z*${f(1 / (WRAP * WRAP))});if(uB5.z>0.){float e=uB5.x+uB5.y*z,q=1.-ss(e-mix(18.,45.,ss(1.5,4.,j.tau)),e+8.,j.xr+w.y*min(1.05*j.tau,.66+.745*j.tau));life*=q;j.push*=q;}
 j.amp=wedge*(1.-.45*j.open)*mix(.62,1.,ss(-13.,-6.,j.tau))*life;
 j.life=life;j.shift=uB1.w*w.z*(min(j.te+${f(T_PRE)},0.)+(j.tau-j.te));
 j.row=rowOf(j.te,v.z);return j;}
J clock(int k,float z){vec4 w=uW[k],v=uV[k];J j=clockLite(k,z);j.meta=atlas0(META,j.row,v.x);j.crest=j.xr+j.shift+w.y*j.meta.x;
 if(uB4.z>0.){float p=uB0.z,u=j.crest-uB6.x-(z>=0.?uB6.y:uB6.z)*(sqrt(z*z+p*p)-p);if(u>0.){float m=(uB4.y-1.)*(u-${f(SETTLE)}*(1.-exp(-u/${f(SETTLE)})));j.crest+=m;j.shift+=m;}} // WaveField.settle()
 return j;}
// How white the water still is: fades with the break clock, or with the surge where there is one.
float white(J j,float from,float to,float from0){return max(1.-ss(from,to,j.tau-from0),uB4.z>0.?.9*ss(2.,3.,j.te)*ss(0.,.4,j.push)*ss(uB4.x-1.,uB4.x+1.,j.tau):0.);}
Prev prevClock;
J joints(float z){J j=clock(1,z),p=clock(0,z);prevClock=Prev(p.crest,p.xr,p.open,p.te,white(p,9.,14.,0.));j.front=.5*(j.crest+p.crest);j.rear=.5*(j.crest+clock(2,z).crest);return j;}
float chop(vec2 p,out vec2 g){float h=0.;g=vec2(0);for(int i=0;i<2;i++){vec4 q=uRx[i]*p.x+uRz[i]*p.y+uRp[i],c=cos(q)*uRa[i];h+=dot(sin(q),uRa[i]);g+=vec2(dot(c,uRx[i]),dot(c,uRz[i]));}return h;}
float fade(J j,float x){return j.life*ss(0.,.8*(j.crest-j.rear),x-j.rear)*ss(0.,.8*(j.front-j.crest),j.front-x);}
struct P{vec2 p;float row,label;};
P section(J j,int col,float z){
 vec4 w=uW[1],v=uV[1];float g=(float(col)-TIP)/7.,s=1./sqrt(w.y/10.);
 float rag=.035*exp(-g*g)*(sin(z*.83*s+v.y*5.)+.6*sin(z*1.9*s+v.y*9.))*ss(-.2,.5,j.te),row=rowOf(j.te+rag,v.z);
 P o;o.row=row;vec2 q=atlas0(col,row,v.x).xy;
 float x=j.xr+j.shift+w.y*(j.meta.x+q.x),y=w.y*j.amp*q.y;
 if(col<30)x=max(x,j.rear);else if(float(col)>CAVE)x=min(x,j.front);
 y*=ss(0.,.9*w.y,x-j.rear)*ss(0.,.9*w.y,j.front-x);
 o.p=vec2(x,y);o.label=x;return o;}
float labelAt(P p,int col){return p.label+uW[1].y*atlas1(col,p.row,uV[1].x).x;}   // material coordinate: where this water started
int span(int c){int d=20-abs(c-56);return d>0?1+min(7,d>>1):1;}
float dss(float a,float b,float x){x=(x-a)/(b-a);return x<=0.||x>=1.?0.:6.*x*(1.-x)/(b-a);}
float spread(float l,float fd){return ss(.02,.12,l)*ss(.015,.1,fd);}
vec2 lie(vec2 d,float fd){float l=length(d),k=spread(l,fd);return k>0.?mix(vec2(1,0),d/l,k):vec2(1,0);} // direction of the section, level where columns lie on top of each other
struct Bump{float h,l,z,rip,q;}; // displacement along the normal, its slopes along the label and z, strength of the ripples, squeeze
// Chop, steps and strength of the ripples at one place: the maths of WaveField.bumpy() and src/rough.js. ds: the section from the column behind to the one ahead, dl: change of label over it, fd: fade().
Bump bumps(J j,float c,float x,float z,float label,vec2 ds,float dl,float fd){
 float l=length(ds),ok=spread(l,fd),tx=lie(ds,fd).x,q=mix(1.,ok>0.?clamp(abs(dl)/l,.25,4.5):1.,ok*fd),td=uV[1].z,W=ss(.05,.5,tx),own=ss(0.,.015,fd),th=own*ss(-.8,-.35,j.te);Bump b=Bump(0.,0.,0.,0.,q);
 if(th>0.&&c>=0.){float s=20.*ss(td-.3,td+.2,j.te)-5.*(1.-ss(-.4,0.,j.te));W*=1.-th*ss(46.,60.,c)*(1.-ss(131.+s,145.+s,c));}
 if(W<=0.||uRg.x<=0.)return b;
 float on=c<0.?0.:own*ss(-3.,-1.,j.te)*ss(46.,62.,c)*(1.-ss(160.,182.,c)),G=(1.+.25*(sin(.083*x+.031*z+1.)+sin(.052*z-.049*x+4.)))*sqrt(q)*mix(1.,uRg.z,on),g=W*min(G,${f(CAP.chop)}/(uRg.x*sqrt(q*q*uRg.y+1.-uRg.y)));
 vec2 u=vec2(0),v=u;float h=0.;if(fd>0.)h+=fd*chop(vec2(label,z),u);if(fd<1.)h+=(1.-fd)*chop(vec2(x,z),v);u=mix(v,u,fd)*g;b.h=h*g;b.l=u.x;b.z=u.y;b.rip=W*min(G*uRg.w,uRb/max(1.,q));
 if(uSh[0].x>0.&&c>=0.){vec4 H=uSh[0],K=uSh[1];float a=(z-H.y)/H.w,st=(l>1e-4?abs(ds.y)/l:0.)/max(tx,.05),m=label-H.z-K.x*(z-H.y),e=K.y+K.z;if(abs(a)<1.&&m>0.&&m<e){
  float E=(1.-a*a)*(1.-a*a),A=H.x*W*clamp((${f(CAP.step)}-st)/(1.+${f(CAP.step)}*st)/(.577*q),0.,1.)*ss(0.,.25,fd)*ss(-2.4,-1.,j.te)*(1.-ss(.45*td,td,j.te)),s=ss(0.,K.y,m)-ss(K.y,e,m),sl=E*A*(dss(0.,K.y,m)-dss(K.y,e,m));b.h+=A*E*s;b.l+=sl;b.z+=A*s*-4.*a*(1.-a*a)/H.w-K.x*sl;}}
 for(int i=0;i<2;i++)if(uBo[i].w>0.){vec2 a=(vec2(x,z)-uBo[i].xy)/uBo[i].z;float d=dot(a,a),e=d>16.?0.:exp(-d),A=W*uBo[i].w;b.h+=A*(1.-.7*d)*e;a*=A*e*-2.*(1.7-.7*d)/uBo[i].z;b.l+=a.x;b.z+=a.y;}
 return b;}
`;
export const PARITY_VS = `#version 300 es
${SURFACE}
in vec2 aP;out vec4 oP;out vec4 oB;void main(){int c=int(aP.x+.5);float z=aP.y;J j=joints(z);P p=section(j,c,z);int ca=max(c-span(c),0),cb=min(c+span(c),int(LAST));P a=section(j,ca,z),b=section(j,cb,z);vec2 ds=b.p-a.p;float lb=labelAt(p,c),fd=fade(j,p.p.x);
 Bump m=bumps(j,float(c),p.p.x,z,lb,ds,labelAt(b,cb)-labelAt(a,ca),fd);vec2 T=lie(ds,fd);oP=vec4(p.p+m.h*vec2(c>0&&c<int(LAST)?-T.y*fd:0.,T.x),lb,j.te);oB=vec4(m.h,m.l,m.z,m.rip);gl_Position=vec4(0);}`;
export const PARITY_FS = `#version 300 es
precision mediump float;out vec4 c;void main(){c=vec4(1);}`;

export const WATER_VS = `#version 300 es
${SURFACE}
${NOISE}
const float GRID_A=${f(GRID[0])},GRID_B=${f(GRID[1])},GRID_C=${f(GRID[2])};
in vec2 aG;                              // column code, alongshore parameter
uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uGrid; // zc inner rowStep foamLife
uniform vec2 uOuter;                     // 1 if this strip is the seaward / shoreward end
out vec3 vPos;out vec3 vN;out vec3 vT;out vec4 vUV;out vec4 vS;out vec4 vK;out vec4 vF;out vec4 vQ;out vec3 vR; // ripples: slope along T, along z, and how much they follow the label instead of x
void main(){
 float k=aG.y,k3=k*k*k,z=uGrid.x+uGrid.y*(GRID_A*k+GRID_B*k3)+GRID_C*k3*k3*k;J j=joints(z);vec4 w=uW[1],v=uV[1];float L=w.y;
 float rear=mix(j.rear,min(j.rear,j.crest)-9000.,uOuter.x),front=mix(j.front,j.front+9000.,uOuter.y);
 float c=aG.x;vec3 pos,N,T;vec4 aux=vec4(0,2.,0.,3.1416);float label,stretch=1.,dl=1.;vec2 ds=vec2(1,0),raw=ds;int col=int(clamp(c,0.,LAST)+.5);
 P p=section(j,col,z);vec4 aux0=atlas1(col,p.row,v.x);p.label+=L*aux0.x;
 if(c<0.){float q=1.+c/21.;q=uOuter.x>.5?1.-pow(1.-q,3.5):q;float x0=p.p.x;x0=max(x0,j.rear);float x=mix(rear,x0,q);pos=vec3(x,0,z);label=x+L*aux0.x;N=vec3(0,1,0);T=vec3(1,0,0);}
 else if(c>LAST){float q=(c-LAST)/13.;q=uOuter.y>.5?pow(q,3.5):q;float x=mix(p.p.x,front+.2*L*(1.-uOuter.y),q);pos=vec3(x,0,z);label=x;N=vec3(0,1,0);T=vec3(1,0,0);} // laps over the next strip, whose rows differ, or the sky shows through the joint
 else{
  int ca=max(col-span(col),0),cb=min(col+span(col),int(LAST));P a=section(j,ca,z),b=section(j,cb,z);float e=.02*L;J je=clock(1,z+e);je.front=j.front+je.crest-j.crest;je.rear=j.rear+je.crest-j.crest;P q=section(je,col,z+e);
  ds=raw=b.p-a.p;dl=labelAt(b,cb)-labelAt(a,ca);float l=max(length(ds),1e-4);if(l<1e-3*L)ds=(c<30.||c>TOE||p.p.x>j.front-.01*L||j.te>v.z+2.||j.amp<.25?vec2(1e-2,0.):vec2(1e-3,-1e-2))*L*.1,l=length(ds);
  stretch=clamp(dl/l,.12,1.6);T=vec3(ds/l,0);
  vec3 dz=vec3(q.p-p.p,e);N=normalize(cross(dz,vec3(ds,0)));pos=vec3(p.p,z);label=p.label;aux=mix(aux,aux0,j.life);} // a wave that has sunk away shades nothing
 // ---- foam state from the break clock ----
 float post=j.te-v.z,reefOn=1.-ss(.25,.75,j.open),sp=sqrt(9.81*L),tq=w.x*sp/L;
 float dx=pos.x-j.crest,dC=dx/L,cb=.72*sp,dist=pos.x-(j.xr+j.shift+L*(j.meta.x+j.meta.z)),pb=post,rg=1.;
 float body=0.,film=0.,seam=1.;                  // thick aerated water; 0 where the lip meets the trough
 if(c>=0.&&c<=LAST&&post>-.05&&reefOn>0.){
  // ragged alongshore: pb delays the whitening, rg sets how far each tongue of foam runs ahead
  pb-=.42*vn2(vec2(z*2.3/L+v.y*3.,v.y))+.16*vn2(vec2(z*7.9/L,v.y+4.));if(c>TIP)rg=.25+1.05*vn2(vec2(z*1.7/L+v.y,tq*.55))+.6*vn2(vec2(z*5.3/L,tq*1.1+3.));
  float outer=ss(CREST-10.,TIP,c)*(1.-ss(TIP+2.,TIP+8.,c)),cyy=j.meta.w*L*j.amp;
  body=outer*ss(-.02,.75,pb-.30*(TIP-c)/(TIP-CREST));seam=ss(.02,.30,length(vec2(dist,pos.y-cyy))/L);
  if(c>CAVE)body=max(body,ss(-.06,.35,pb)*exp(-pow(max(0.,dist)/(L*(.20+.06*min(post,3.))*rg),2.))*ss(-.25*L,-.02*L,dist));
  float collapse=ss(.9,1.9,pb);if(c>TIP)body=max(body,collapse*(1.-ss(CAVE+6.,CAVE+14.+20.*rg,c)));
  if(c>CAVE){body=max(body,ss(-.04,.16,mix(post,pb,.3))*(1.-ss(1.5,3.,post))*ss(.004,.03+.05*rg,pos.y/L)*ss(-.05*L,.03*L,dist)*.9);film=.78*ss(-.06,.6,pb)*exp(-pow(max(0.,dist)/(L*(.55+.10*min(post,4.))*rg),2.))*reefOn*(1.-ss(5.,11.,post));} // thrown water is white; a thin film runs out ahead of it
  if(c<=CREST)body=max(body,ss(.6,2.0,pb)*exp(-pow(dC/(-.55),2.)*1.));else if(c<=TIP)body=max(body,.92*ss(.9,2.4,pb));
  body*=reefOn*white(j,7.,12.5,v.z);
 }
 float feather=(c>=0.&&c<=LAST)?exp(-pow((c-TIP)/(c<TIP?10.:6.),2.))*ss(-.45,.45,j.te)*reefOn*(1.-ss(.4,1.,post)):0.;
 if(uKind[1].z<2.&&c>=0.&&c<=LAST){float s=(z-w.w)/(1.7*L),low=mix(TIP+2.,CAVE+16.,ss(.4,3.5,j.tau));feather=max(feather,exp(-s*s)*ss(CREST-6.,CREST+6.,c)*(1.-ss(low-16.,low,c))*ss(-.1,.5,j.tau)*(1.-ss(2.5,5.5,j.tau)));} // a wave that only caps: a patch of foam at the peak slides part way down and dies
 // time since whitewater last passed this patch of water, from this wave or the one before it; both strips of a joint use the same formula
 float ownAge=(j.crest-pos.x)/cb,own=ss(0.,L,pos.x-j.xr-.3*L)*ss(.4,1.2,post)*reefOn;
 Prev pj=prevClock;float Lp=uW[0].y,pAge=(pj.crest-label)/(.72*sqrt(9.81*Lp)),pr=ss(0.,Lp,label-pj.xr-.3*Lp)*(1.-ss(.25,.75,pj.open))*ss(.4,1.2,pj.te-uV[0].z);
 float resid=max(own*exp(-max(ownAge,0.)/uGrid.w)*step(-.2*L,j.crest-pos.x)*white(j,9.,14.,0.),pr*exp(-max(pAge,0.)/uGrid.w)*step(j.crest-.2*L,pos.x+1e-3)*pj.foam);
 if(uOuter.y>.5)resid*=1.-ss(L*3.,L*14.,pos.x-j.crest);
 float kk=c>LAST?0.:fade(j,pos.x);Bump bm=bumps(j,c>LAST?-1.:c,pos.x,z,label,raw,dl,kk);{vec2 t=lie(raw,kk);float near=1.-ss(300.,1100.,distance(pos,uEye));bm.h*=near;pos+=vec3(c>0.&&c<LAST?-t.y*kk*bm.h:0.,t.x*bm.h,0); // chop is under a pixel far out, where the mesh is too coarse for it
  N=normalize(N-T*bm.l*bm.q*near-vec3(0,0,bm.z*near));vR=vec3(bm.rip*bm.q/stretch,bm.rip,kk);}
 // Whitewater frame: sd runs over the crest and down the front, so the roller can pour down it for ever without a reset.
 // Foam behind the crest and ahead of the toe sits on still water instead (world x). roll says which of the two rules.
 float bump=0.,sd=dx+ss(CREST-4.,CREST+10.,c)*(j.meta.y*L*j.amp-p.p.y*(c>CAVE?.25:1.)),roll=0.,xs=pos.x;vec2 pw=vec2(1);
  // Each wave leaves the water about L further in. Texture coordinates count those shifts, so foam and ripples stay put when the next strip takes over.
 float Lf=uB1.w*uB1.w/${f(C0 * C0 * 9.81)},tex=label-Lf*v.w-(dx<0.?(1.-kk)*(Lf+L*aux0.x):0.);
 if(resid>.004)pw=mix(pw,vec2(vn2(vec2(tex,z)*.62/Lf),vn2(vec2(z,tex)*1.7/Lf)),ss(.004,.08,resid));  // slow noise: patches of open water between the foam, and the warp of its texture
 if(body>.02){
  roll=ss(-.34*L,-.02*L,dx)*(1.-ss(-.04*L,.24*L,dist)*ss(.7,1.6,post));
  float fz=pow(L/10.,.35)/L,fr=4.6*fz,old=1.-ss(2.5,8.5,post),fine=1.-ss(.55,1.25,uGrid.y*(GRID_A+3.*GRID_B*k*k)*uGrid.z*fr*1.9);
  float jet=exp(-pow((post-.42)/.36,2.))*ss(-.05*L,.12*L,dist),op=1.-ss(1.1,1.6,post);  // splash-up; cavity still open
  float A=L*((.055+.045*ss(0.,.5,post))*old*mix(seam,1.,ss(.9,1.6,post))+.045*jet)*body;
  vec4 n1=vec4(0),n2=n1;vec3 gr=n1.xyz;float zq=z*fr+v.y*7.;
  if(roll>.004){vec3 q=vec3(sd*fr-tq*.5*L*fr,tq*.45,zq);n1=noised(q);n2=noised(q*vec3(2.1,2.1,1.9)+7.);bump=roll*(n1.x*.6+n2.x*.4*fine);gr=roll*(n1.yzw*.6+n2.yzw*vec3(2.1,2.1,1.9)*.4*fine)*fr;}
  if(roll<.996){vec3 q=vec3(xs*fr,tq*.35+5.,zq);n1=noised(q);n2=noised(q*vec3(2.1,2.1,1.9)+3.);bump+=(1.-roll)*(n1.x*.6+n2.x*.4*fine);gr+=(1.-roll)*(n1.yzw*.6+n2.yzw*vec3(2.1,2.1,1.9)*.4*fine)*fr;}
  bump=mix(.5,bump+.2*(1.-fine),old);gr=vec3(gr.x,-gr.x*roll*step(CREST,c),gr.z);
  float shut=ss(.35,1.3,post);vec3 dir=normalize(mix(N,vec3(.45,.89,0.),max(shut,jet)));N=normalize(mix(N,normalize(vec3(clamp(dx/(.55*L),-.35,1.),.75,0.)),shut*.75));
  A*=mix(.6,1.,ss(-.05*L,.3*L,sd));vec3 dp=dir*A*(c>TIP&&c<CAVE?(bump-.3)*2.*(1.-op):mix((bump-.3)*2.,bump*1.3,c<=TIP?op:0.));pos+=dp;sd+=(1.-ss(-.08*L,.06*L,dist))*.8*(dp.x-dp.y*step(CREST,c));N=normalize(N-A*1.7*(gr-dot(gr,N)*N));}
 {float wp=1.5*sqrt(L/10.)*bump;vQ=vec4(sd+wp,xs-wp,roll,pw.x);} // bent by the lumps, which hides the tiling
 vPos=pos;vN=N;vT=T*stretch;vUV=vec4(tex,z,label,pw.y);vS=vec4(c,post,j.te,pos.y/L);vK=vec4(aux.y*L,aux.z,aux.w,body);vF=vec4(max(resid,film),feather,bump,reefOn);
 gl_Position=uVP*vec4(pos,1);}
`;
export const SKY_FN = `
uniform vec3 uSun,uSunCol,uZen,uHor;uniform vec4 uSkyP; // haze cloud land time
uniform vec3 uAt;uniform vec4 uRow; // the eye | Pipeline's row of palms, a line on the ground: normal x z, distance from the origin, height of the ground
vec3 skyBase(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-y*mix(5.5,2.6,uSkyP.x)));float m=max(dot(d,uSun),0.);
 c+=uSunCol*(.22*pow(m,6.)+.38*pow(m,60.))*mix(.6,1.,uSkyP.x);return c;}
vec3 clouds(vec3 d,vec3 c){if(d.y<.015)return c;vec2 p=d.xz/(d.y+.12)*1.15+vec2(uSkyP.w*.004,0.);float n=fbm2(p*1.3),n2=fbm2(p*3.1+9.);
 float k=smoothstep(1.-uSkyP.y,1.45-uSkyP.y,n*1.15+n2*.28)*smoothstep(.015,.16,d.y),m=max(dot(d,uSun),0.);
 vec3 lit=mix(uHor*1.05,uSunCol*.82,.40)+uSunCol*.6*pow(m,8.);return mix(c,mix(lit,uZen*.9+uHor*.25,smoothstep(.45,.95,n)*.55),k*.86);}
float ridge(float a,float f,float s){return fbm2(vec2(a*f+s,s*3.7));}
float palms(float az,float e,float n,float s,float px){ // one row of palms: leaning trunk, drooping star of fronds
 float u=az*n+s,i=floor(u),r=h11(i*1.7+s),q=h11(i*3.1+s*2.),H=.030+.026*r,y=clamp(e/H,0.,1.5),x=(fract(u)-.5-.5*(q-.5))/n-(q-.5)*.016*y*y;
 float k=smoothstep(.0010+px,.0010-px*.5,abs(x))*step(e,H);vec2 v=vec2(x,e-H+70.*x*x);float a=atan(v.y,v.x);
 return max(k,smoothstep(px,-px,length(v)-.0125*(.32+.68*pow(abs(cos(a*3.5+q*6.)),.8))));}
vec4 land(vec3 d){ // colour, coverage. Far land only, painted on the horizon ring by azimuth; everything near is real ground, see src/ground.js
 float az=atan(d.z,d.x),e=d.y/length(d.xz);int L=int(uSkyP.z+.5);vec3 fog=uHor;float cov=0.;vec3 c=vec3(0);
 float sh=smoothstep(2.05,1.15,abs(az)); // shore half of the ring, +x
 float px=fwidth(e)+1e-4;if(sh<=0.||e<-.002||e-px>(L==1?.36:L==2?.30:.12))return vec4(0);
 if(L==1){ // high green ridges cut by valleys, a lower spur in front, a line of palms at the water
  sh=smoothstep(2.05,1.45,abs(az));float r=ridge(az,2.6,3.),v=1.-abs(2.*vn2(vec2(az*4.3,5.))-1.),h=(.035+.23*pow(r,1.35)+.050*v*v+.018*ridge(az,17.,8.)+.012*ridge(az,70.,4.))*sh,h2=(.018+.10*ridge(az,5.,12.))*sh,h3=(.007+.008*vn2(vec2(az*120.,4.)))*sh;
  cov=smoothstep(h+px,h-px,e);float t=ridge(az*1.5+e*3.,30.,2.),g=ridge(az*7.+e*9.,3.,5.);c=mix(vec3(.018,.060,.026),vec3(.075,.16,.055),t)*(.35+1.3*g);c=mix(c,fog,.20+.30*smoothstep(.03,.24,e));
  float k=smoothstep(h2+px,h2-px,e);c=mix(c,mix(vec3(.012,.048,.018),fog,.10)*(.6+.8*t),k);c=mix(c,vec3(.010,.032,.012),smoothstep(h3+px,h3-px,e));}
 else if(L==2){ // low ridge inland; palms along the top of the beach, where the map puts it
  float h=(.020+.050*ridge(az,3.,21.))*sh;vec2 w=d.xz/length(d.xz);float s=(uRow.z-dot(uRow.xy,uAt.xz))/dot(uRow.xy,w),u=(dot(uAt.xz,vec2(-uRow.y,uRow.x))+s*dot(w,vec2(-uRow.y,uRow.x)))*.005,ee=(uAt.y+e*s-uRow.w)*.005,q=px*abs(s)*.005,pm=.016+.010*vn2(vec2(u*95.,2.))+.004*vn2(vec2(u*320.,7.)); // drawn in units of 200 m
  cov=smoothstep(h+px,h-px,e);c=mix(mix(vec3(.014,.042,.020),vec3(.034,.066,.030),ridge(az,40.,1.)),mix(fog,uZen,.5),.14);
  float k=0.;if(s>0.&&s<4e3&&ee<.09){k=max(smoothstep(pm+q,pm-q,ee),max(palms(u,ee,23.,.3,q),palms(u,ee,37.,.7,q)));}
  c=mix(c,mix(vec3(.022,.038,.018)*(.7+.7*vn2(vec2(u*300.,ee*300.))),fog,clamp(s/2e4,0.,.6)),k);cov=max(cov,k);}
 else if(L==3){float h=(.012+.050*ridge(az,2.2,4.))*sh;cov=smoothstep(h+px,h-px,e);c=mix(vec3(.05,.07,.06)*(.7+.6*ridge(az*3.+e*4.,20.,3.)),fog,.45);} // coast range
 else if(L==4){ // the town's high cliff behind the fort, falling to pine hills along the north beach. Heights and distance (1.7 km) assumed
  vec2 w=d.xz/length(d.xz);float b=dot(uAt.xz,w),s=-b+sqrt(max(b*b-dot(uAt.xz,uAt.xz)+2.9e6,0.)),a=atan(uAt.z+s*w.y,uAt.x+s*w.x),g=(uAt.y+e*s)/1700.,h=(.016+.010*ridge(a,4.,2.)+.004*ridge(a,40.,5.)+.046*smoothstep(-.18,.06,a)*(1.-.06*ridge(a,30.,2.)))*smoothstep(.33,.17,a)*smoothstep(-1.9,-1.2,a),p2=px*s/1700.;
  cov=smoothstep(h+p2,h-p2,g);c=mix(mix(vec3(.16,.125,.08)*(.6+.8*vn2(vec2(a*90.,g*260.))),vec3(.030,.042,.018),max(smoothstep(.80*h,.9*h,g),smoothstep(-.02,-.14,a))),fog,.30);}
 return vec4(c*(.55+.6*uSunCol),cov*step(-.002,e));}
vec3 skyFull(vec3 d){vec3 c=clouds(d,skyBase(d));vec4 l=land(d);return mix(c,l.rgb,l.a);}
`;
export const TONE = `
vec3 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
export const SKY_VS = `#version 300 es
in vec2 aP;out vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,1.,1.);}`;
export const SKY_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform mat4 uInv;uniform float uExp;uniform sampler2D uEnv;
${NOISE}${SKY_FN}${TONE}
void main(){vec4 a=uInv*vec4(vP,1,1);vec3 d=normalize(a.xyz/a.w);vec3 c=skyFull(d);float m=max(dot(d,uSun),0.);c+=uSunCol*6.*smoothstep(.99990,.99996,m);if(d.y<-.002)c=textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,.50382),1.5).rgb;o=vec4(tone(c),1);}`; // past the end of the water, the haze that WATER_FS ends in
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
in vec3 vPos;in vec3 vN;in vec3 vT;in vec4 vUV;in vec4 vS;in vec4 vK;in vec4 vF;in vec4 vQ;in vec3 vR;out vec4 o;
uniform vec4 uRr;                        // ripple tile: cos and sin of the wind over its size, how far it has slid, steepest slope times size
uniform vec4 uBo[2];                     // boils, as in SURFACE
uniform sampler2D uDet,uFoam,uBil,uEnv,uWake,uRip;uniform vec3 uEye,uSun,uSunCol,uZen,uHor,uDeep,uScat,uAbs;uniform vec4 uM; // murk swash L wind
uniform vec4 uT;                         // time, haze, debug mode, -
uniform vec4 uWk;                        // wake patch: x0 z0 1/size on
uniform float uExp;
const float CREST=${f(LM.crest)},TIP=${f(LM.tip)},CAVE=${f(LM.cave)};
${TONE}${FLOOR_GLSL}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
vec3 env(vec3 d,float lod){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod-1.).rgb;}  // the map is 512x256; lods are quoted for 1024x512
void main(){
 vec3 gx=dFdx(vPos),gy=dFdy(vPos);vec4 qx=dFdx(vQ),qy=dFdy(vQ);vec2 ux=dFdx(vUV.xy),uy=dFdy(vUV.xy); // gradients taken outside the branches below
 vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec3 N=normalize(vN);
 // Winding tells the two sides of the lip apart; billows fold over themselves, so whitewater is always seen from outside.
 bool back=gl_FrontFacing&&vK.w<.02&&vS.x>CREST&&vS.x<176.&&vS.z>-1.;{float s=back?-1.:1.;N=normalize(N+V*s*max(0.,.06-s*dot(N,V)));}
 float lk=1./sqrt(uM.z/10.);vec2 uv=vUV.xy;float t=uT.x,pn=ss(.22,.68,.65*vQ.w+.35*vUV.w);
 // slopes ride with the water, so ripples are drawn up the face. d1: the ripples a board feels, on the label (vUV.z) of a wave and on x between waves. d2, d3: finer still, for the light only
 vec2 r1=vec2(uRr.x*vUV.z+uRr.y*uv.y-uRr.z,uRr.x*uv.y-uRr.y*vUV.z),r2=vec2(uRr.x*vPos.x+uRr.y*uv.y-uRr.z,uRr.x*uv.y-uRr.y*vPos.x),r2x=dFdx(r2),r2y=dFdy(r2),r3=mix(r2,r1,vR.z),r3x=dFdx(r3),r3y=dFdy(r3);
 vec4 d1=texture(uRip,r1);if(vR.z<.995)d1=mix(textureGrad(uRip,r2,r2x,r2y),d1,vR.z);
 {float w=.5*ss(45.,130.,dist);if(w>0.){mat2 M=mat2(.655,.268,-.268,.655);vec4 e=textureGrad(uRip,M*r3+.37,M*r3x,M*r3y);d1=.5+((d1-.5)*(1.-w)+vec4((e.xy-.5)*M/.708,e.zw-.5)*w)/sqrt(1.-2.*w+2.*w*w);}} // far off the repeats of the tile would line up, so a second copy, turned and larger, is laid over it, riding on the wave like the first
 vec2 rs1=(d1.xy-.5)*uRr.w;rs1=vec2(uRr.x*rs1.x-uRr.y*rs1.y,uRr.y*rs1.x+uRr.x*rs1.y)*vR.xy;
 vec4 d2=texture(uDet,uv.yx*.171*lk-vec2(.021,.015)*t),d3=texture(uDet,uv*.63*lk+vec2(-.05,.03)*t);
 float far=exp(-dist/(55.*uM.z)),calm=1.;vec2 rim=vec2(0);for(int i=0;i<2;i++)if(uBo[i].w>0.){vec2 e=(vPos.xz-uBo[i].xy)/uBo[i].z;float r=length(e)+1e-3;if(r>2.8)continue;calm*=1.-.9*exp(-r*r*r);r-=1.25+.12*sin(atan(e.y,e.x)*3.+t*.4);rim+=normalize(e)*exp(-9.*r*r)*sin(11.*r-3.*t)*uBo[i].w;} // water welling up over the reef is slick, with a ring of small waves pushed up around it
 vec2 sl=rim+calm*rs1+calm*((d2.xy-.5)*.50*far+(d3.xy-.5)*.42*exp(-dist/(12.*uM.z)))*(.26+.024*uM.w)*mix(1.,.62,ss(.02,.35,vS.w));
 vec2 wk=vec2(0);float wfoam=0.;
 if(uWk.w>.5){vec2 q=(vUV.zy-uWk.xy)*uWk.z;if(all(greaterThan(q,vec2(.01)))&&all(lessThan(q,vec2(.99)))){vec4 W=texture(uWake,q);float e=1./256.;wk=vec2(texture(uWake,q+vec2(e,0)).x-texture(uWake,q-vec2(e,0)).x,texture(uWake,q+vec2(0,e)).x-texture(uWake,q-vec2(0,e)).x)*uWk.z*128.;wfoam=W.z;}}
 vec3 Tz=normalize(vec3(0,0,1)-N*N.z);vec3 n=normalize(N-(sl.x+wk.x)*vT*1.-(sl.y+wk.y)*Tz);
 float NV=dot(n,V);if(back){n=-n;NV=-NV;}NV=max(NV,.02);
 // sky interval in the section plane -> direct sun, ambient and what a reflected ray sees
 float lo=vK.y,hi=vK.z,ts=atan(uSun.y,uSun.x),w=.16;float sunv=ss(lo-w,lo+w,ts)*(1.-ss(hi-w,hi+w,ts));sunv=mix(sunv,1.,uSun.z*uSun.z*.25);
 float amb=clamp((cos(lo)-cos(hi))*.5,0.,1.);amb=.10+.90*amb;
 vec3 skyA=mix(uHor,uZen,.45)*1.0;
 float NL=dot(n,uSun);
 // ---- body colour
 float th=vK.x;vec3 trans=exp(-uAbs*th*(1.6+.4*uM.z/10.))*(.24+1.17*d1.b+.35*d2.b);
 float vs=max(dot(-V,uSun),0.);
 vec3 light=skyA*amb+uSunCol*sunv*(.35+.65*max(NL,0.));
 float up=ss(-.05,.55,vS.w);
 // ---- the bottom: light goes down to it and back up, and is lost exponentially along both ways. What the water itself sends back grows with the same path.
 vec3 bt=vec3(0),deep=vec3(1);float over=ss(CREST-4.,TIP,vS.x)*(1.-ss(CAVE,CAVE+5.,vS.x))*ss(-1.2,0.,vS.z)*(1.-ss(1.5,3.,vS.y)),see=(1.-over)*(1.-.75*up),depth=vPos.y-floorBroad(floorMap(vPos.xz)).x; // over: the lip has air under it
 {vec3 K=uAbs+uM.x;float mv=sqrt(1.-(1.-V.y*V.y)*.5625),way=1./mv+1./sqrt(1.-(1.-uSun.y*uSun.y)*.5625);
  if(see>.02&&K.g*depth*way<5.5){float lod=log2(max(length(gx.xz),length(gy.xz))+1e-4);vec2 q=vPos.xz-(V.xz*.75/mv-n.xz*.3)*max(depth,0.);vec4 g=floorRead(q,lod); // where the bent line of sight meets the bottom
   depth=max(vPos.y-g.x,.02);vec3 path=exp(-K*depth*way);float play=1.+(d1.b*d2.b*4.-1.)*.55*sunv*ss(0.,1.2,depth)*exp(-.22*depth-1.6*max(lod+3.,0.)); // light gathered by the ripples
   bt=floorAlbedo(g,q,lod)*path*light*play*see;deep=1.-path*see;}}
 vec3 body=(uDeep*(.35+light)+uScat*light*(.07+.40*up*(1.-n.y*.6)))*deep;
 body+=uScat*2.1*trans*(skyA*.42+uSunCol*(.14+.62*pow(vs,3.)))*(.3+.7*ss(.0,.5,vS.w));
 body+=bt;
 body=mix(body,(uScat*1.5+vec3(.05,.07,.07))*light,.42*ss(.05,.8,vF.x)*pn);
 // ---- reflection
 vec3 R=reflect(-V,n);float tr=atan(R.y,R.x);if(tr<-1.5708)tr+=6.28319;float ro=ss(lo-.24,lo+.02,tr)*(1.-ss(hi-.02,hi+.24,tr));ro=mix(1.,ro,ss(.12,.75,length(R.xy))*.9);
 float sig=mix(.13,.24,clamp(dist/(28.*uM.z),0.,1.))+.004*uM.w;vec3 nf=normalize(mix(N*(back?-1.:1.),n,.65));float F=.02+.98*pow(1.-clamp(dot(nf,V),0.,1.),5.*exp(-2.69*sig))/(1.+22.7*pow(sig,1.5));
 vec3 rs=env(vec3(R.x,abs(R.y)+.01,R.z),4.7+.9*clamp(dist/(30.*uM.z),0.,1.));if(R.y<0.)rs=mix(rs,uDeep*2.+uScat*.4*light,ss(0.,-.25,R.y));
 vec3 inner=uScat*(.55*skyA+.5*uSunCol*trans)+uDeep;vec3 refl=mix(inner,rs,ro);
 vec3 H=normalize(uSun+V);float rough=mix(.055,.16,clamp(dist/(40.*uM.z),0.,1.)),a2=rough*rough,nh=max(dot(n,H),0.),dg=nh*nh*(a2-1.)+1.;float spec=a2/(3.14159*dg*dg)*.25*(.02+.98*pow(1.-max(dot(V,H),0.),5.))*max(NL,0.)*sunv;
 vec3 c=mix(body,refl,F)+uSunCol*min(spec*3.,6.);
 // ---- foam
 float fk=lk*.055,fl=.055*mix(lk,1.,.75),face=ss(CREST-2.,TIP+6.,vS.x)*(1.-ss(150.,190.,vS.x))*ss(-3.,-.6,vS.z);vec4 f1=vec4(0),f2=f1,f3=f1; // turned off the axes of the wave and warped by the slow noise, or the tile repeats in rows
 vec2 fc1=mat2(.84,.54,-.54,.84)*uv*fl+.02*(d2.xy-.5)+uM.z*vec2(.029*vQ.w,.017*vUV.w),fx=dFdx(fc1),fy=dFdy(fc1);
 float shore=uM.y*ss(.75,.05,depth+.22*sin(t*.9+7.*d2.b+.13*vPos.z))*ss(-.6,.1,depth+.5);bool foamy=vF.x>.004||vF.y>.021||wfoam>0.||shore>.004; // water washing round rocks and up the sand
 if(foamy||(face>0.&&vF.x>0.)){f1=textureGrad(uFoam,fc1,fx,fy);}
 if(foamy){f2=textureGrad(uFoam,uv.yx*fl*2.7+.4,ux.yx*fl*2.7,uy.yx*fl*2.7);f3=textureGrad(uFoam,uv*fl*9.,ux*fl*9.,uy*fl*9.);}
 float lace=clamp(f1.r*.72+f2.r*.34*f1.b+.08*f3.g,0.,1.);float D=max(clamp(vF.x*.9*(.62+.55*f1.b)*mix(.16,1.12,pn),0.,1.),shore*(.45+.5*f1.b));
 float foam=ss(1.02-D,1.30-D*.85,lace+.12)*ss(0.,.12,D);
 if(vF.y>.021){vec2 q=vUV.yx/uM.z,ex=ux.yx/uM.z,ey=uy.yx/uM.z;const vec2 a=vec2(.7,.30),b=vec2(2.1,.75); // the lip: torn foam stretched along the throw
  foam=max(foam,.95*ss(0.,.34,vF.y*.82-1.+textureGrad(uFoam,q*a+.1,ex*a,ey*a).a*.55+textureGrad(uFoam,q*b+.4,ex*b,ey*b).r*.55+(f3.r-.3)*.35));}
 foam=max(foam,ss(.25,.8,wfoam*(.5+f2.r)));
 // streaks on the face: foam lines stretched by the label field
 vec2 sc=vec2(uv.x*fk*.22+.1*d2.x,uv.y*fk*.83+.12*d2.b),sx=dFdx(sc),sy=dFdy(sc);
 if(face>0.){float s1=textureGrad(uFoam,sc,sx,sy).b*(.2+.9*d2.b)*.60+textureGrad(uFoam,vec2(uv.x*fk*.6,uv.y*fk*4.7),ux*fk*vec2(.6,4.7),uy*fk*vec2(.6,4.7)).r*.75;foam=max(foam,(.05+.30*D+.10*vF.w)*face*ss(.50,1.0,s1+.30*D));}
 // Whitewater: one read per scale in the roller frame, one in still water, and both only where they meet.
 float body2=vK.w,hgt=0.,thick=0.;vec2 rs2=vec2(0);vec4 b1=vec4(0),b2=b1;
 if(body2>.02){float ka=fk*1.5,kc=ka*2.9,run=.5*sqrt(9.81*uM.z)*t;vec2 h=vec2(0,.7),q=vec2(vQ.x-run+.37*uv.y,uv.y),q2=vec2(vQ.y+.37*uv.y,uv.y); // slanted, or the tile repeats as a chain along the roller
  if(vQ.z>.02){vec2 x=vec2(qx.x+.37*ux.y,ux.y),y=vec2(qy.x+.37*uy.y,uy.y);b1=vQ.z*textureGrad(uBil,q*ka,x*ka,y*ka);x+=h*gx.y;y+=h*gy.y;b2=vQ.z*textureGrad(uBil,(q+h*vPos.y).yx*kc+.3,x.yx*kc,y.yx*kc);}
  if(vQ.z<.98){vec2 x=vec2(qx.y+.37*ux.y,ux.y),y=vec2(qy.y+.37*uy.y,uy.y);b1+=(1.-vQ.z)*textureGrad(uBil,q2*ka+.4,x*ka,y*ka);x+=h*gx.y;y+=h*gy.y;b2+=(1.-vQ.z)*textureGrad(uBil,(q2+h*vPos.y).yx*kc+.7,x.yx*kc,y.yx*kc);} // the finer read leans with height, so steep sides are not streaked
  hgt=clamp((vF.z*.36+b1.b*.40+b2.b*.24-.28)*2.,0.,1.);thick=ss(1.02-body2*1.35,1.28-body2*1.35,hgt);
  rs2=(b1.xy-.5)*50.*ka+(b2.yx-.5)*50.*kc*.40;}
 float all=max(foam,thick);
 if(all>.004){
  vec3 Nb=N*(back?-1.:1.),Ts=normalize(vT-Nb*dot(vT,Nb)+vec3(1e-5,0,0)),Zs=normalize(vec3(0,0,1)-Nb*Nb.z);vec3 fn=normalize(Nb-(rs2.x*Ts+rs2.y*Zs)*uM.z*.045*thick);
  float sl2=dot(fn,uSun),fd2=ss(-.45,1.,sl2),ao=mix(1.,.42+.62*ss(.0,.75,hgt),thick);
  float lipf=ss(.05,.4,vF.y),ambF=mix(amb,max(amb,.62),ss(.0,.5,vS.y));ambF=mix(ambF,1.15,lipf);vec3 wet=mix(uScat*.9+vec3(.42,.50,.52),vec3(.92,.94,.95),mix(1.,ss(-.05,.45,hgt),thick)); // hollows show the water between the bubbles
  vec3 fc=wet*(skyA*1.10*ambF*(.55+.45*fn.y)*ao+uSunCol*sunv*.88*fd2*ao)+uScat*.14*light+lipf*uSunCol*(.05+.16*f3.g);
  c=mix(c,fc,all*mix(.52+.42*f2.r,.985,thick));}
 float fog=1.-exp(-pow(dist/(uM.z*mix(260.,105.,uT.y)),1.35));vec3 fd=normalize(vec3(-V.x,.012,-V.z));c=mix(c,env(fd,2.5),clamp(fog,0.,1.));
 if(uT.z>.5){vec3 q=vec3(.12);if(uT.z<1.5)q=vS.y>0.?mix(vec3(.95,.93,.85),vec3(.75,.35,.2),ss(0.,8.,vS.y)):(vS.z>0.?vec3(.1,.85,.65):mix(vec3(.05,.12,.3),vec3(.1,.5,.8),ss(-6.,0.,vS.z)));
  else if(uT.z<2.5){vec2 g=abs(fract(uv/(.25*uM.z))-.5);q=mix(vec3(.05,.3,.45),vec3(.95),ss(.44,.48,max(g.x,g.y)));}
  else q=vec3(1.-clamp(th/(.6*uM.z),0.,1.),amb,sunv);c=q*(.45+.65*max(n.y*.5+.5,0.));}
 if(uT.z<-1.5)c=uT.z>-2.5?vec3(F):uT.z>-3.5?vec3(ro):uT.z>-4.5?rs*.8:body*2.;
 o=vec4(tone(c),1);}`;

// Spray is stateless too: every particle's launch time and launch point come from the same break clock.
export const SPRAY_VS = `#version 300 es
${SURFACE}
${NOISE}
in vec2 aQ;uniform mat4 uVP;uniform vec3 uRight,uUp,uEye;uniform vec4 uP; // z0 z1 wind count
uniform vec4 uK; // first id, first z cell, ids per cell, kind selector
out vec4 vQ;out vec4 vC;
void main(){
 float id=float(gl_InstanceID)+uK.x,s=id*1.37+uV[1].w*17.13;vec4 h=vec4(h11(s),h11(s+1.7),h11(s+3.1),h11(s+5.3)),g=vec4(h11(s+7.7),h11(s+9.1),h11(s+11.9),h11(s+13.3));
 vec4 w=uW[1],v=uV[1];float L=w.y,z=mix(uP.x,uP.y,(uK.y+floor((float(gl_InstanceID)+.5)/uK.z)+h.x)/32.),kind=uK.w,sp=sqrt(9.81*L);
 vec4 save=w;J j=clockLite(1,z);gl_Position=vec4(2,2,2,1);vQ=vec4(0);vC=vec4(0);
 if(j.open>.42||abs(j.amp)<.01)return;
 float te;int col;vec3 v0;float life,size,al,drag,crisp=0.;float hw=uP.z*.514;
 if(kind<.34){te=mix(-.35,v.z*1.05,g.x);col=int(TIP)-2;v0=vec3(-.20*sp-hw*.55,(.18+.38*h.y)*sp,(g.y-.5)*.12*sp)*1.;life=1.1+1.6*h.z;size=.022+.075*h.z*h.z;al=.42*(.45+uP.z/11.);drag=1.3;}
 else if(kind<.74){ // landing: a third goes up as a tall curtain just after touchdown, the rest is thrown ahead; both leave from in front of the contact line
  float burst=.40+1.15*vn2(vec2(z*2.6/L,v.y+9.));bool up=g.y<.40;te=v.z+mix(-.04,up?.45:1.4,g.x*g.x);col=int(CAVE)+19+int(6.*h.w*h.w);
  v0=up?vec3((.10+.40*h.y)*sp,(.45+.85*h.z)*sp*burst,(g.w-.5)*.30*sp):vec3((.10+.85*h.y)*sp,(.25+1.05*h.z*h.z)*sp*burst,(g.w-.5)*.5*sp);
  life=(up?.9:.7)+1.1*g.z;size=up?.030+.050*h.w*h.w:.010+.040*h.w*h.w;al=up?.80:.90;drag=up?1.:.5;crisp=up?.45:1.;}
 else if(kind<.84){te=v.z+mix(.5,1.1,g.x);col=int(CAVE)-6;v0=vec3(.8*sp,(.02+.22*h.y)*sp,uRide[1].x*(z>w.w||uB0.y<.99?1.:-1.)*(1.2+1.3*h.z)*sp);life=.8+.7*g.z;size=.04+.07*g.w;al=.13;drag=1.5;}
 else{te=v.z+mix(1.,7.5,g.x);col=int(mix(CREST,TIP,g.y));v0=vec3((.45+.55*h.y)*sp,(.12+.40*h.z*h.z)*sp,(g.w-.5)*.4*sp);life=.5+.9*g.z;size=.016+.045*g.w*g.w;al=.50;drag=.7;crisp=.6;}
 float tauNow=j.tau,age=(tauNow-te)*w.z;life*=sqrt(L/10.);if(age<0.||age>life||uKind[1].z<2.&&te>uKind[1].z)return; // a wave that only caps never throws the rest
 float row=rowOf(te,v.z);vec4 a=atlas0(col,row,v.x);float xm=atlas0(META,row,v.x).x;
 vec3 p0=vec3(j.xr+L*(xm+a.x),L*j.amp*a.y,z);v0.xy+=a.zw*sp*vec2(.55,kind<.34?.2:.0);
 float k=drag/sqrt(L/10.),ek=exp(-k*age),e=(1.-ek)/k;vec3 vt=vec3(-hw*.8,-9.81/k*.55,0.);if(kind<.34||(kind>.74&&kind<.84))vt.y=-.9;vec3 p=p0+vt*age+(v0-vt)*e,vel=vt+(v0-vt)*ek;
 float q=age/life,r=L*size*pow(L/10.,-.2)*(.55+1.9*q)*1.15;p.y+=crisp*.6*r;if(p.y<-.5*r)return;
 float near=ss(.6*r,3.*r,length(p-uEye));vC=vec4(al*ss(0.,.07,q)*(1.-q)*(1.-q)*(1.-ss(.1,.42,j.open))*near,h.y,g.z,.62+.38*ss(0.,.35*L,p.y));
 if(vC.x<.004)return;
 vec2 d=vec2(dot(vel,uRight),dot(vel,uUp));float vl=length(d),an=h.z*6.28+q*1.5;vec2 ax=mix(vec2(cos(an),sin(an)),d/max(vl,.01),step(.01,crisp));float st=1.+crisp*.9*ss(.05,.6,vl/sp); // thrown water draws out along its path
 vec2 c=(ax*aQ.x*st+vec2(-ax.y,ax.x)*aQ.y/sqrt(st))*r;p+=uRight*c.x+uUp*c.y;vQ=vec4(aQ,crisp,crisp>0.?p.y/r:9.);gl_Position=uVP*vec4(p,1);}`;
export const SPRAY_FS = `#version 300 es
precision highp float;in vec4 vQ;in vec4 vC;out vec4 o;uniform sampler2D uFoam;uniform vec3 uSunCol,uZen,uHor;uniform float uExp;
${TONE}
void main(){float r=dot(vQ.xy,vQ.xy);if(r>1.)discard;vec4 n=texture(uFoam,vQ.xy*mix(.085,.12,vQ.z)+vC.yz*7.);
 float m=(1.-r)*(.15+1.25*n.a*n.a+.5*n.r)-.12,a=vC.x*mix(smoothstep(0.,.85,m),(1.-r)*sqrt(1.-r)*mix(.22,1.25,smoothstep(.35,.80,n.g*.65+n.a*.45-.25*r))*smoothstep(.08,.55,n.a*.8+n.r*.4),vQ.z)*smoothstep(-.1,.7,vQ.w); // the last factor hides the straight cut at the waterline
 vec3 c=mix(uHor,uZen,.35)*(.72+.34*n.a)+uSunCol*.62*(.50+.5*n.a+.2*vQ.y);o=vec4(tone(c*vC.w)*a,a);}`;
export const WAKE_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform sampler2D uPrev;uniform vec4 uHit;uniform vec4 uShift; // uv, radius, strength
void main(){vec2 u=vP*.5+.5+uShift.xy;float e=1./256.;vec4 c=texture(uPrev,u);if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))c=vec4(0);
 float l=texture(uPrev,u+vec2(e,0)).x+texture(uPrev,u-vec2(e,0)).x+texture(uPrev,u+vec2(0,e)).x+texture(uPrev,u-vec2(0,e)).x;
 float v=(c.y+(l*.25-c.x)*1.1)*.985,h=(c.x+v)*.994;vec2 b=vP*.5+.5;vec2 d=(b-uHit.xy)/uHit.z;float g=exp(-dot(d,d));h-=uHit.w*g*.5;float f=c.z*.992+abs(uHit.w)*g*1.4;
 float m=smoothstep(0.,.06,min(min(b.x,1.-b.x),min(b.y,1.-b.y)));o=vec4(h*m,v*m,min(f,1.4)*m,0);}`;
// Reads every output of the water's vertex shader and does nothing else: what is left of the cost is the shape. The inputs are copied from that shader so the two always fit.
export const FLAT_FS = (() => { const v = [...WATER_VS.matchAll(/out (vec[234]) (v\w+);/g)]; return `#version 300 es
precision highp float;${v.map(m => `in ${m[1]} ${m[2]};`).join('')}out vec4 o;void main(){o=vec4(fract(${v.map(m => m[2] + '.x').join('+')}),0.,0.,1.);}`; })();
