import { COLS, WIDTH, META, ROWS, ROW_V, ROW_T, LM, C0, T_PRE, T_POST, POST_K } from './layout.js';
const f = x => Number.isInteger(x) ? x + '.0' : String(x);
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
uniform vec4 uB0;                        // dir back peakWidth tanPeel
uniform vec4 uB1;                        // reach channel wrap C
uniform vec4 uB2;                        // wedge wedgeWidth layerA layerB
uniform vec4 uB3;                        // chop k sqrt(k) time
uniform vec4 uW[3];                      // prev,self,next: t-T, L, tu, zp
uniform vec4 uV[3];                      // m seed td index
const int META=${META};const float CREST=${f(LM.crest)},TIP=${f(LM.tip)},CAVE=${f(LM.cave)},TOE=${f(LM.toe)},LAST=${f(COLS - 1)};
struct J{float te,tau,xr,shift,amp,open,row,crest,front,rear;vec4 meta;};
struct Prev{float crest,xr,open,te,tau;};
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
 vec4 w=uW[k],v=uV[k];J j;float zr=uB0.x*(z-w.w),pw=uB0.z,d=sqrt(zr*zr+pw*pw)-pw,xr=d*(zr>=0.?1.:uB0.y)*uB0.w;
 float n=.5*sin(z/61.+v.y*1.7)+.3*sin(z/23.+v.y*2.9)+.2*sin(z/9.1+v.y*4.3);
 j.tau=(w.x-xr/uB1.w)/w.z+.22*n;
 j.open=ss(uB1.x-uB1.y,uB1.x+uB1.y,zr>=0.?zr:-zr*(.55+.45*uB0.y));
 j.te=softmin(j.tau,mix(18.,-1.5,sqrt(j.open)),.35);
 float g=zr/uB2.y,wedge=uB2.x>0.?1.+uB2.x*(exp(-g*g)-.35):1.;
 j.xr=xr-uB1.z*zr*zr;
 j.amp=wedge*(1.-.45*j.open)*mix(.62,1.,ss(-13.,-2.5,j.tau))*(1.-ss(mix(10.,6.,j.open),mix(14.,9.,j.open),j.tau));
 j.shift=uB1.w*w.z*(min(j.te+${f(T_PRE)},0.)+(j.tau-j.te));
 j.row=rowOf(j.te,v.z);return j;}
J clock(int k,float z){vec4 w=uW[k],v=uV[k];J j=clockLite(k,z);j.meta=atlas0(META,j.row,v.x);j.crest=j.xr+j.shift+w.y*j.meta.x;return j;}
Prev prevClock;
J joints(float z){J j=clock(1,z),p=clock(0,z);prevClock=Prev(p.crest,p.xr,p.open,p.te,p.tau);j.front=.5*(j.crest+p.crest);j.rear=.5*(j.crest+clock(2,z).crest);return j;}
float chop(vec2 p,out vec2 g){
 float k=uB3.y,q=uB3.z,t=uB3.w;vec4 kx=vec4(.31,.22,-.63,.55)*k,kz=vec4(.12,-.41,.37,.86)*k,a=vec4(.42,.30,.20,.14)*uB3.x;
 vec4 ph=kx*p.x+kz*p.y+vec4(1.55,-1.9,2.5,-3.1)*t*q,c=cos(ph)*a;g=vec2(dot(c,kx),dot(c,kz));return dot(sin(ph),a);}
float fade(J j,float x){return ss(0.,.8*(j.crest-j.rear),x-j.rear)*ss(0.,.8*(j.front-j.crest),j.front-x);}
struct P{vec2 p;float row,label;};
P section(J j,int col,float z){
 vec4 w=uW[1],v=uV[1];float g=(float(col)-TIP)/7.,s=1./sqrt(w.y/10.);
 float rag=.05*exp(-g*g)*(sin(z*1.9*s+v.y*5.)+.7*sin(z*4.3*s+v.y*9.))*ss(-.2,.5,j.te),row=rowOf(j.te+rag,v.z);
 P o;o.row=row;vec2 q=atlas0(col,row,v.x).xy;
 float x=j.xr+j.shift+w.y*(j.meta.x+q.x),y=w.y*j.amp*q.y;
 if(col<30)x=max(x,j.rear);else if(float(col)>CAVE)x=min(x,j.front);
 y*=ss(0.,.9*w.y,x-j.rear)*ss(0.,.9*w.y,j.front-x);
 o.p=vec2(x,y);o.label=x;return o;}
float labelAt(P p,int col){return p.label+uW[1].y*atlas1(col,p.row,uV[1].x).x;}   // material coordinate: where this water started
`;
export const PARITY_VS = `#version 300 es
${SURFACE}
in vec2 aP;out vec4 oP;void main(){J j=joints(aP.y);P p=section(j,int(aP.x+.5),aP.y);vec2 g;float lb=labelAt(p,int(aP.x+.5));oP=vec4(p.p.x,p.p.y+mix(chop(vec2(p.p.x,aP.y),g),chop(vec2(lb,aP.y),g),fade(j,p.p.x)),lb,j.te);gl_Position=vec4(0);}`;
export const PARITY_FS = `#version 300 es
precision mediump float;out vec4 c;void main(){c=vec4(1);}`;

// Same outputs as the water shader's inputs, almost no work: separates the cost of the wave's shape from its shading.
export const FLAT_FS = `#version 300 es
precision highp float;in vec3 vPos;in vec3 vN;in vec3 vT;in vec2 vUV;in vec4 vS;in vec4 vK;in vec4 vF;in vec3 vQ;out vec4 o;void main(){o=vec4(fract(vPos.x+vN.x+vT.x+vUV.x+vS.x+vK.x+vF.x+vQ.x),0.,0.,1.);}`;
export const WATER_VS = `#version 300 es
${SURFACE}
${NOISE}
in vec2 aG;                              // column code, alongshore parameter
uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uGrid; // zc inner outer foamLife
uniform vec2 uOuter;                     // 1 if this strip is the seaward / shoreward end
out vec3 vPos;out vec3 vN;out vec3 vT;out vec2 vUV;out vec4 vS;out vec4 vK;out vec4 vF;out vec3 vQ;
void main(){
 float k=aG.y,z=uGrid.x+uGrid.y*k+uGrid.z*k*k*k*k*k*k*k;J j=joints(z);vec4 w=uW[1],v=uV[1];float L=w.y;
 float rear=mix(j.rear,min(j.rear,j.crest)-9000.,uOuter.x),front=mix(j.front,j.front+9000.,uOuter.y);
 float c=aG.x;vec3 pos,N,T;vec4 aux=vec4(0,2.,0.,3.1416);float label,stretch=1.;int col=int(clamp(c,0.,LAST)+.5);
 P p=section(j,col,z);vec4 aux0=atlas1(col,p.row,v.x);p.label+=L*aux0.x;
 if(c<0.){float q=1.+c/21.;q=uOuter.x>.5?1.-pow(1.-q,3.5):q;float x0=p.p.x;x0=max(x0,j.rear);float x=mix(rear,x0,q);pos=vec3(x,0,z);label=x+L*aux0.x;N=vec3(0,1,0);T=vec3(1,0,0);}
 else if(c>LAST){float q=(c-LAST)/13.;q=uOuter.y>.5?pow(q,3.5):q;float x=mix(p.p.x,front,q);pos=vec3(x,0,z);label=x;N=vec3(0,1,0);T=vec3(1,0,0);}
 else{
  P a=section(j,max(col-1,0),z),b=section(j,min(col+1,int(LAST)),z);float e=.02*L;J je=clock(1,z+e);je.front=j.front+je.crest-j.crest;je.rear=j.rear+je.crest-j.crest;P q=section(je,col,z+e);
  vec2 ds=b.p-a.p;float l=max(length(ds),1e-4);if(l<1e-3*L)ds=(c<30.||c>TOE?vec2(1e-2,0.):vec2(1e-3,-1e-2))*L*.1,l=length(ds);
  stretch=clamp((labelAt(b,min(col+1,int(LAST)))-labelAt(a,max(col-1,0)))/l,.12,1.6);T=vec3(ds/l,0);
  vec3 dz=vec3(q.p-p.p,e);N=normalize(cross(dz,vec3(ds,0)));pos=vec3(p.p,z);label=p.label;aux=aux0;}
 // ---- foam state from the break clock ----
 float post=j.te-v.z,reefOn=1.-ss(.25,.75,j.open),sp=sqrt(9.81*L);
 float dC=(pos.x-j.crest)/L,cb=.72*sp;
 float body=0.,seam=1.;                  // thick aerated water; 0 where the lip meets the trough
 if(c>=0.&&c<=LAST){
  float outer=ss(CREST-10.,TIP,c)*(1.-ss(TIP+2.,TIP+8.,c)),contact=ss(TIP+4.,CAVE-6.,c);
  float land=ss(-.02,.5,post);
  body=outer*ss(-.02,.75,post-.30*(TIP-c)/(TIP-CREST));
  float cx=j.meta.z,xl=j.meta.x,cyy=j.meta.w*L*j.amp,dist=pos.x-(j.xr+j.shift+L*(xl+cx));seam=ss(.02,.30,length(vec2(dist,pos.y-cyy))/L);
  if(c>CAVE)body=max(body,land*exp(-pow(max(0.,dist)/(L*(.32+.10*min(post,3.))),2.))*ss(-.25*L,-.02*L,dist));
  float collapse=ss(.9,1.9,post);if(c>TIP&&c<=CAVE+30.)body=max(body,collapse);
  if(c<=CREST)body=max(body,ss(.6,2.0,post)*exp(-pow(dC/(-.55),2.)*1.));
  body*=reefOn*(1.-ss(7.,12.5,j.tau-v.z));
 }
 float feather=(c>=0.&&c<=LAST)?exp(-pow((c-TIP)/6.,2.))*ss(-.35,.35,j.te)*reefOn*(1.-ss(.4,1.,post)):0.;
 // time since whitewater last passed this patch of water, from this wave or the one before it
 float ownAge=(j.crest-pos.x)/cb,own=ss(.0,.7*L,label-j.xr-.3*L)*ss(.4,1.2,post)*reefOn;
 Prev pj=prevClock;float pAge=(pj.crest-label)/(.72*sqrt(9.81*uW[0].y)),pr=ss(0.,1.2*L,label-pj.xr-.3*L)*(1.-ss(.25,.75,pj.open))*ss(.4,1.2,pj.te-uV[0].z);
 float resid=max(own*exp(-max(ownAge,0.)/uGrid.w)*step(-.2*L,j.crest-pos.x)*(1.-ss(9.,14.,j.tau)),pr*exp(-max(pAge,0.)/uGrid.w)*step(j.crest-.2*L,pos.x+1e-3)*(1.-ss(9.,14.,pj.tau)));
 if(uOuter.y>.5)resid*=1.-ss(L*3.,L*14.,pos.x-j.crest);
 vec2 cg,cq;float kk=c>LAST?0.:fade(j,pos.x);float ch=mix(chop(vec2(pos.x,z),cq),chop(vec2(label,z),cg),kk);pos.y+=ch;
 N=normalize(N-T*mix(cq.x*T.x,cg.x*stretch,kk)-vec3(0,0,mix(cq.y,cg.y,kk)));
 // billowing whitewater
 float bump=0.;
 if(body>.02){
  float A=L*(.085+.075*ss(0.,.5,post)*(1.-ss(3.,9.,post)))*body*mix(seam,1.,ss(.9,1.6,post)),fr=4.2/L;vec3 q=vec3((pos.x-j.crest)*fr-.9*w.x*sp/L*.55,pos.y*fr+.35*w.x*sp/L,z*fr+v.y*7.);
  vec4 n1=noised(q),n2=noised(q*2.3+7.);bump=n1.x*.62+n2.x*.38;vec3 gr=(n1.yzw*.62+n2.yzw*.38*2.3)*fr;
  float shut=ss(.35,1.3,post);vec3 dir=normalize(mix(N,vec3(.45,.89,0.),shut));N=normalize(mix(N,normalize(vec3(clamp((pos.x-j.crest)/(.55*L),-.35,1.),.75,0.)),shut*.75));pos+=dir*A*(bump-.22)*1.7;N=normalize(N-A*1.35*(gr-dot(gr,N)*N));}
 vQ=vec3(pos.x-j.crest,pos.y,z);vPos=pos;vN=N;vT=T*stretch;vUV=vec2(label,z);vS=vec4(c,post,j.te,pos.y/L);vK=vec4(aux.y*L,aux.z,aux.w,body);vF=vec4(resid,feather,bump,reefOn);
 gl_Position=uVP*vec4(pos,1);}
`;
export const SKY_FN = `
uniform vec3 uSun,uSunCol,uZen,uHor;uniform vec4 uSkyP; // haze cloud land time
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
vec4 land(vec3 d){ // colour, coverage; painted on the horizon ring by azimuth
 float az=atan(d.z,d.x),e=d.y/length(d.xz);int L=int(uSkyP.z+.5);vec3 fog=uHor;float cov=0.;vec3 c=vec3(0);
 float sh=smoothstep(2.05,1.15,abs(az)); // shore half of the ring, +x
 float px=fwidth(e)+1e-4;if(sh<=0.&&L!=4||e<-.002||e-px>(L==1?.36:.09))return vec4(0); // nothing but Tahiti stands higher than .09
 if(L==1){ // high green ridges cut by valleys, a lower spur in front, a line of palms at the water
  sh=smoothstep(2.05,1.45,abs(az));float r=ridge(az,2.6,3.),v=1.-abs(2.*vn2(vec2(az*4.3,5.))-1.),h=(.035+.23*pow(r,1.35)+.050*v*v+.018*ridge(az,17.,8.)+.012*ridge(az,70.,4.))*sh,h2=(.018+.10*ridge(az,5.,12.))*sh,h3=(.007+.008*vn2(vec2(az*120.,4.)))*sh;
  cov=smoothstep(h+px,h-px,e);float t=ridge(az*1.5+e*3.,30.,2.),g=ridge(az*7.+e*9.,3.,5.);c=mix(vec3(.018,.060,.026),vec3(.075,.16,.055),t)*(.35+1.3*g);c=mix(c,fog,.20+.30*smoothstep(.03,.24,e));
  float k=smoothstep(h2+px,h2-px,e);c=mix(c,mix(vec3(.012,.048,.018),fog,.10)*(.6+.8*t),k);c=mix(c,vec3(.010,.032,.012),smoothstep(h3+px,h3-px,e));}
 else if(L==2){ // sand right behind the break, palms standing over it, low ridge inland
  float h=(.020+.050*ridge(az,3.,21.))*sh,pm=(.016+.010*vn2(vec2(az*95.,2.))+.004*vn2(vec2(az*320.,7.)))*sh;
  cov=smoothstep(h+px,h-px,e);c=mix(mix(vec3(.06,.09,.05),vec3(.12,.13,.07),ridge(az,40.,1.)),fog,.5);
  float k=smoothstep(pm+px,pm-px,e);if(sh>.02){float ee=e/sh;k=max(k,max(palms(az,ee,23.,.3,px),palms(az,ee,37.,.7,px)));}
  c=mix(c,vec3(.022,.038,.018)*(.7+.7*vn2(vec2(az*300.,e*300.))),k);cov=max(cov,k);float sd=smoothstep(.0085+px,.0085-px,e)*smoothstep(0.,.25,sh);c=mix(c,vec3(.72,.60,.42)*uSunCol,sd);}
 else if(L==3){ // coast range far off; the point itself, flat on top, dropping to rocks on the right, with its radar dome
  float a=az-.55,far=(.012+.050*ridge(az,2.2,4.))*sh,h=.046*smoothstep(-.62,-.30,a)*smoothstep(.36,.27,a)*(.86+.22*ridge(az,9.,2.))+.004*ridge(az,60.,6.),rk=.022*smoothstep(.030,.004,abs(a-.42))+.013*smoothstep(.022,.003,abs(a-.50))+.017*smoothstep(.012,.002,abs(a-.465));
  h=max(h*step(-.62,a)*step(a,.40),rk);cov=smoothstep(far+px,far-px,e);c=mix(vec3(.07,.09,.08),fog,.62);
  float k=smoothstep(h+px,h-px,e)*step(.002,h);vec3 cl=mix(vec3(.036,.031,.022)*(.40+1.2*ridge(az*4.+e*2.,22.,3.)),vec3(.012,.017,.010),smoothstep(.62*h,.9*h,e));c=mix(c,mix(cl,fog,.09),k);cov=max(cov,k);
  vec2 q=vec2(a+.13,e-.056);float dome=smoothstep(.0135+px,.0135-px,length(q)),base=step(abs(q.x),.0085)*step(.036,e)*step(e,.050),mast=step(abs(a+.055),.0013)*step(.036,e)*step(e,.066);
  c=mix(c,vec3(.10),max(base,mast)*.8);c=mix(c,vec3(.95)*(.62+.38*smoothstep(-.01,.012,q.y)),dome);cov=max(cov,max(dome,max(base,mast)));}
 else if(L==4){ // to the right facing shore: high cliff, stepping down to a low point that carries the fort and lighthouse
  float a=1.78-az,cl=(.026+.046*smoothstep(.07,.30,a))*smoothstep(-.035,.012,a)*smoothstep(1.75,1.0,a)*(1.-.10*ridge(az,26.,2.)),dune=.013*smoothstep(-1.9,-1.2,az)*step(.2,a);
  cl=max(cl,dune);cov=smoothstep(cl+px,cl-px,e)*step(.003,cl);c=mix(vec3(.066,.046,.028)*(.40+1.1*vn2(vec2(az*60.,e*220.)))*(.75+.5*vn2(vec2(az*17.,3.))),vec3(.022,.025,.013),smoothstep(.78*cl,cl,e));
  float fx=a-.060,f0=.0235,b=step(abs(fx),.034)*step(e,f0+.0135+.0025*step(.5,fract(fx*140.))),tx=abs(fx+.008),tw=step(tx,.0052)*step(e,f0+.034),cap=step(tx,.0074)*step(abs(e-f0-.034),.0016),lamp=step(tx,.0036)*step(e,f0+.043)*step(f0+.034,e);
  c=mix(c,vec3(.13,.105,.07),b*step(f0-.002,e));c=mix(c,vec3(.30,.016,.010),tw*step(f0+.0135,e));c=mix(c,vec3(.02),max(cap,lamp));cov=max(cov,max(b,max(tw,max(cap,lamp))));
  c=mix(c,fog,.10);}
 return vec4(c*(.55+.6*uSunCol),cov*step(-.002,e));}
vec3 skyFull(vec3 d){vec3 c=clouds(d,skyBase(d));vec4 l=land(d);return mix(c,l.rgb,l.a);}
`;
const TONE = `
vec3 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
export const SKY_VS = `#version 300 es
in vec2 aP;out vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,1.,1.);}`;
export const SKY_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform mat4 uInv;uniform float uExp;uniform vec3 uFog;
${NOISE}${SKY_FN}${TONE}
void main(){vec4 a=uInv*vec4(vP,1,1);vec3 d=normalize(a.xyz/a.w);vec3 c=skyFull(d);float m=max(dot(d,uSun),0.);c+=uSunCol*6.*smoothstep(.99990,.99996,m);if(d.y<0.)c=mix(c,uHor*.8,step(d.y,-.004));o=vec4(tone(c),1);}`;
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

export const WATER_FS = `#version 300 es
precision highp float;precision highp int;
in vec3 vPos;in vec3 vN;in vec3 vT;in vec2 vUV;in vec4 vS;in vec4 vK;in vec4 vF;in vec3 vQ;out vec4 o;
uniform sampler2D uDet,uFoam,uEnv,uWake;uniform vec3 uEye,uSun,uSunCol,uZen,uHor,uDeep,uScat,uAbs,uBot;uniform vec4 uM; // clarity bed L wind
uniform vec4 uT;                         // time, exposure, debug mode, lagoon
uniform vec4 uWk;                        // wake patch: x0 z0 1/size on
uniform float uExp;
const float CREST=${f(LM.crest)},TIP=${f(LM.tip)},CAVE=${f(LM.cave)};
${TONE}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
vec3 env(vec3 d,float lod){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod-1.).rgb;}  // the map is 512x256; lods are quoted for 1024x512
void main(){
 vec3 gx=dFdx(vPos),gy=dFdy(vPos),qx=dFdx(vQ),qy=dFdy(vQ);vec2 ux=dFdx(vUV),uy=dFdy(vUV); // gradients taken outside the branches below
 float edge0=abs(vS.x-TIP);if(vS.z>.05&&vS.y<.0&&edge0<9.){float q=vUV.y/uM.z,nt=texture(uFoam,vec2(q*.55,.13+edge0*.004)).a*.55+texture(uFoam,vec2(q*2.1,.57+edge0*.012)).r*.55;if(edge0<9.*ss(.05,.9,vS.z)*max(0.,nt*1.5-.42))discard;}
 vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec3 N=normalize(vN);bool back=dot(N,V)<0.;
 float lk=1./sqrt(uM.z/10.);vec2 uv=vUV;float t=uT.x;
 // detail slopes ride with the water: uv is the material label, so ripples are drawn up the face
 vec4 d1=texture(uDet,uv*.047*lk+vec2(.013,.007)*t*lk),d2=texture(uDet,uv.yx*.171*lk-vec2(.021,.015)*t),d3=texture(uDet,uv*.63*lk+vec2(-.05,.03)*t);
 float far=exp(-dist/(55.*uM.z));vec2 sl=((d1.xy-.5)*.55+(d2.xy-.5)*.50*far+(d3.xy-.5)*.42*exp(-dist/(12.*uM.z)))*(.26+.024*uM.w)*mix(1.,.62,ss(.02,.35,vS.w));
 vec2 wk=vec2(0);float wfoam=0.;
 if(uWk.w>.5){vec2 q=(uv-uWk.xy)*uWk.z;if(all(greaterThan(q,vec2(.01)))&&all(lessThan(q,vec2(.99)))){vec4 W=texture(uWake,q);float e=1./256.;wk=vec2(texture(uWake,q+vec2(e,0)).x-texture(uWake,q-vec2(e,0)).x,texture(uWake,q+vec2(0,e)).x-texture(uWake,q-vec2(0,e)).x)*uWk.z*128.;wfoam=W.z;}}
 vec3 Tz=normalize(vec3(0,0,1)-N*N.z);vec3 n=normalize(N-(sl.x+wk.x)*vT*1.-(sl.y+wk.y)*Tz);
 float NV=dot(n,V);if(back){n=-n;NV=-NV;}NV=max(NV,.02);
 // sky interval in the section plane -> direct sun, ambient and what a reflected ray sees
 float lo=vK.y,hi=vK.z,ts=atan(uSun.y,uSun.x),w=.16;float sunv=ss(lo-w,lo+w,ts)*(1.-ss(hi-w,hi+w,ts));sunv=mix(sunv,1.,uSun.z*uSun.z*.25);
 float amb=clamp((cos(lo)-cos(hi))*.5,0.,1.);amb=.10+.90*amb;
 vec3 skyA=mix(uHor,uZen,.45)*1.0;
 float NL=dot(n,uSun);
 // ---- body colour
 float th=vK.x;vec3 trans=exp(-uAbs*th*(1.6+.4*uM.z/10.));
 float vs=max(dot(-V,uSun),0.);
 vec3 light=skyA*amb+uSunCol*sunv*(.35+.65*max(NL,0.));
 float up=ss(-.05,.55,vS.w);
 vec3 body=uDeep*(.35+light)+uScat*light*(.16+.40*up*(1.-n.y*.6));
 body+=uScat*2.1*trans*(skyA*.42+uSunCol*(.14+.62*pow(vs,3.)))*(.3+.7*ss(.0,.5,vS.w));
 float depth=max(uM.y*(.6+.4*uT.w)+vPos.y,.3);
 if(uM.x>.01&&vPos.x>-uM.z*4.){float path=depth*(1.+1./max(NV,.25))*.62;vec3 bt=uBot*(.55+.9*textureGrad(uFoam,vPos.xz*.011,gx.xz*.011,gy.xz*.011).b*textureGrad(uFoam,vPos.xz*.041+.3,gx.xz*.041,gy.xz*.041).a);body+=bt*exp(-uAbs*path)*light*uM.x*ss(-uM.z*4.,uM.z*1.5,vPos.x-0.)*(1.-.75*up);}
 // ---- reflection
 vec3 R=reflect(-V,n);float tr=atan(R.y,R.x);if(tr<-1.5708)tr+=6.28319;float ro=ss(lo-.24,lo+.02,tr)*(1.-ss(hi-.02,hi+.24,tr));ro=mix(1.,ro,ss(.12,.75,length(R.xy))*.9);
 float sig=mix(.13,.24,clamp(dist/(28.*uM.z),0.,1.))+.004*uM.w;vec3 nf=normalize(mix(N*(back?-1.:1.),n,.65));float F=.02+.98*pow(1.-clamp(dot(nf,V),0.,1.),5.*exp(-2.69*sig))/(1.+22.7*pow(sig,1.5));
 vec3 rs=env(vec3(R.x,abs(R.y)+.01,R.z),4.7+.9*clamp(dist/(30.*uM.z),0.,1.));if(R.y<0.)rs=mix(rs,uDeep*2.+uScat*.4*light,ss(0.,-.25,R.y));
 vec3 inner=uScat*(.55*skyA+.5*uSunCol*trans)+uDeep;vec3 refl=mix(inner,rs,ro);
 vec3 H=normalize(uSun+V);float rough=mix(.055,.16,clamp(dist/(40.*uM.z),0.,1.)),a2=rough*rough,nh=max(dot(n,H),0.),dg=nh*nh*(a2-1.)+1.;float spec=a2/(3.14159*dg*dg)*.25*(.02+.98*pow(1.-max(dot(V,H),0.),5.))*max(NL,0.)*sunv;
 vec3 c=mix(body,refl,F)+uSunCol*min(spec*3.,6.);
 // ---- foam
 float fk=lk*.055,face=ss(CREST-2.,TIP+6.,vS.x)*(1.-ss(150.,190.,vS.x))*ss(-3.,-.6,vS.z);vec4 f1=vec4(0),f2=f1,f3=f1;vec2 fc1=uv*fk+.02*(d1.xy-.5),fx=dFdx(fc1),fy=dFdy(fc1);
 bool foamy=vF.x>.004||vF.y>.021||wfoam>0.;
 if(foamy||(face>0.&&vF.x>0.)){f1=textureGrad(uFoam,fc1,fx,fy);}
 if(foamy){f2=textureGrad(uFoam,uv.yx*fk*2.7+.4,ux.yx*fk*2.7,uy.yx*fk*2.7);f3=textureGrad(uFoam,uv*fk*9.,ux*fk*9.,uy*fk*9.);}
 float lace=clamp(f1.r*.72+f2.r*.34*f1.b+.08*f3.g,0.,1.);float D=clamp(vF.x*(.62+.55*f1.b),0.,1.);
 float foam=ss(1.02-D,1.30-D*.85,lace+.12)*ss(0.,.12,D);
 float ft=vF.y*.95;foam=max(foam,ss(1.-ft,1.35-ft,f2.a*.5+f3.a*.55+.1)*ss(0.02,.2,ft));
 foam=max(foam,ss(.25,.8,wfoam*(.5+f2.r)));
 // streaks on the face: foam lines stretched by the label field
 vec2 sc=vec2(uv.x*fk*.22+.1*d1.x,uv.y*fk*1.9),sx=dFdx(sc),sy=dFdy(sc);
 if(face>0.){float s1=textureGrad(uFoam,sc,sx,sy).b*.6+textureGrad(uFoam,vec2(uv.x*fk*.6,uv.y*fk*4.7),ux*fk*vec2(.6,4.7),uy*fk*vec2(.6,4.7)).r*.75;if(uT.z>-.5)foam=max(foam,(.05+.30*D+.10*vF.w)*face*ss(.50,1.0,s1+.30*D));}
 // Whitewater has no useful material coordinates once it is churning, and it is steep and folded, so it is
 // mapped triplanar in the frame that travels with the wave. Water and foam lines keep their labels.
 float body2=vK.w;vec4 b1=vec4(0),b2=b1,b3=b1;vec3 tw=pow(abs(N),vec3(4.));tw/=tw.x+tw.y+tw.z;
 vec3 ta=vQ*fk*1.7+vec3(-.55,.35,.12)*t*fk*2.2,tc=ta*3.1+vec3(-.3,.2,.1)*t*fk;float ka=fk*1.7,kc=ka*3.1;
 if(body2>.02){
  b1=textureGrad(uFoam,ta.zy,qx.zy*ka,qy.zy*ka)*tw.x+textureGrad(uFoam,ta.zx+.37,qx.zx*ka,qy.zx*ka)*tw.y+textureGrad(uFoam,ta.xy+.71,qx.xy*ka,qy.xy*ka)*tw.z;
  b2=textureGrad(uFoam,tc.zy,qx.zy*kc,qy.zy*kc)*tw.x+textureGrad(uFoam,tc.zx+.19,qx.zx*kc,qy.zx*kc)*tw.y+textureGrad(uFoam,tc.xy+.53,qx.xy*kc,qy.xy*kc)*tw.z;}
 float hgt=vF.z*.72+b1.a*.24+b2.a*.14;float edge=ss(.80-body2*1.15,1.12-body2*.75,hgt+.25);float thick=edge*ss(.02,.16,body2);
 float all=max(foam,thick);
 if(all>.004){
  b3=tw.x>tw.y?textureGrad(uFoam,tc.zy*2.8,qx.zy*kc*2.8,qy.zy*kc*2.8):textureGrad(uFoam,tc.zx*2.8,qx.zx*kc*2.8,qy.zx*kc*2.8);
  // bump from screen derivatives of the blended height (Mikkelsen 2010): no extra texture reads
  vec3 dpx=dFdx(vPos),dpy=dFdy(vPos);float px=length(dpx)+length(dpy),hh=(b1.a+b2.a*.45*clamp(.05*uM.z/px,0.,1.))*uM.z*.040*thick*clamp(.045*uM.z/px,0.,1.);vec3 Nb=N*(back?-1.:1.),r1=cross(dpy,Nb),r2=cross(Nb,dpx);float dt=dot(dpx,r1);
  vec3 sg=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);float sgl=length(sg)/max(abs(dt),1e-7);vec3 fn=normalize(Nb-sg/max(abs(dt),1e-7)*min(1.,1.6/max(sgl,1e-4)));float fl=dot(fn,uSun)*.5+.5;
  float ao=mix(1.,.50+.62*ss(.18,.80,hgt),thick);
  float ambF=mix(amb,max(amb,.58),ss(.0,.5,vS.y));vec3 fc=vec3(.90,.93,.95)*(skyA*1.05*ambF*(.6+.4*fn.y)*ao+uSunCol*sunv*.95*fl*fl*ao)+uScat*.16*light*(1.-ao*.6);
  fc=mix(fc,fc*(.82+.3*b3.g),.5);
  c=mix(c,fc,all*mix(.82,.985,thick));}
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
out vec2 vQ;out vec4 vC;
void main(){
 float id=float(gl_InstanceID)+uK.x,s=id*1.37+uV[1].w*17.13;vec4 h=vec4(h11(s),h11(s+1.7),h11(s+3.1),h11(s+5.3)),g=vec4(h11(s+7.7),h11(s+9.1),h11(s+11.9),h11(s+13.3));
 vec4 w=uW[1],v=uV[1];float L=w.y,z=mix(uP.x,uP.y,(uK.y+floor((float(gl_InstanceID)+.5)/uK.z)+h.x)/32.),kind=uK.w,sp=sqrt(9.81*L);
 vec4 save=w;J j=clockLite(1,z);gl_Position=vec4(2,2,2,1);vQ=vec2(0);vC=vec4(0);
 if(j.open>.42||abs(j.amp)<.01)return;
 float te;int col;vec3 v0;float life,size,al,drag;float hw=uP.z*.514;
 if(kind<.34){te=mix(-.35,v.z*1.05,g.x);col=int(TIP)-2;v0=vec3(-.20*sp-hw*.55,(.18+.38*h.y)*sp,(g.y-.5)*.12*sp)*1.;life=1.1+1.6*h.z;size=.022+.075*h.z*h.z;al=.42*(.45+uP.z/11.);drag=1.3;}
 else if(kind<.74){te=v.z+mix(-.04,1.5,g.x*g.x);col=int(CAVE)+14;v0=vec3((.15+.80*h.y)*sp,(.32+.86*pow(h.z,1.4))*sp,(g.y-.5)*.5*sp);life=.8+1.4*g.z;size=.024+.12*g.w*g.w;al=.62;drag=.55;}
 else if(kind<.84){te=v.z+mix(.5,1.1,g.x);col=int(CAVE)-6;v0=vec3(.8*sp,(.02+.22*h.y)*sp,uB0.x*(z>w.w||uB0.y<.99?1.:-1.)*(1.2+1.3*h.z)*sp);life=.8+.7*g.z;size=.04+.07*g.w;al=.13;drag=1.5;}
 else{te=v.z+mix(1.,7.5,g.x);col=int(mix(CREST,TIP,g.y));v0=vec3((.45+.55*h.y)*sp,(.12+.40*h.z*h.z)*sp,(g.w-.5)*.4*sp);life=.5+.9*g.z;size=.018+.06*g.w*g.w;al=.45;drag=.7;}
 float tauNow=j.tau,age=(tauNow-te)*w.z;life*=sqrt(L/10.);if(age<0.||age>life)return;
 float row=rowOf(te,v.z);vec4 a=atlas0(col,row,v.x);float xm=atlas0(META,row,v.x).x;
 vec3 p0=vec3(j.xr+L*(xm+a.x),L*j.amp*a.y,z);v0.xy+=a.zw*sp*vec2(.55,kind<.34?.2:.0);
 float k=drag/sqrt(L/10.),e=(1.-exp(-k*age))/k;vec3 vt=vec3(-hw*.8,-9.81/k*.55,0.);if(kind<.34||(kind>.74&&kind<.84))vt.y=-.9;vec3 p=p0+vt*age+(v0-vt)*e;
 float q=age/life,r=L*size*(.55+1.9*q)*1.15;if(p.y<-.02*L)return;
 float near=ss(.6*r,3.*r,length(p-uEye));vQ=aQ;vC=vec4(al*ss(0.,.07,q)*(1.-q)*(1.-q)*(1.-ss(.1,.42,j.open))*near,h.y,g.z,.55+.45*ss(0.,.35*L,p.y));
 if(vC.x<.004)return;float ca=cos(h.z*6.28+q*1.5),sa=sin(h.z*6.28+q*1.5);vec2 c=mat2(ca,sa,-sa,ca)*aQ*r;gl_Position=uVP*vec4(p+uRight*c.x+uUp*c.y,1);}`;
export const SPRAY_FS = `#version 300 es
precision highp float;in vec2 vQ;in vec4 vC;out vec4 o;uniform sampler2D uFoam;uniform vec3 uSunCol,uZen,uHor;uniform float uExp;
${TONE}
void main(){float r=dot(vQ,vQ);if(r>1.)discard;vec4 n=texture(uFoam,vQ*.085+vC.yz*7.);float a=vC.x*smoothstep(0.,.85,(1.-r)*(.15+1.25*n.a*n.a+.5*n.r)-.12);vec3 c=mix(uHor,uZen,.35)*.85+uSunCol*.62*(.55+.45*vQ.y);o=vec4(tone(c*vC.w)*a,a);}`;
export const WAKE_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform sampler2D uPrev;uniform vec4 uHit;uniform vec4 uShift; // uv, radius, strength
void main(){vec2 u=vP*.5+.5+uShift.xy;float e=1./256.;vec4 c=texture(uPrev,u);if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))c=vec4(0);
 float l=texture(uPrev,u+vec2(e,0)).x+texture(uPrev,u-vec2(e,0)).x+texture(uPrev,u+vec2(0,e)).x+texture(uPrev,u-vec2(0,e)).x;
 float v=(c.y+(l*.25-c.x)*1.1)*.985,h=(c.x+v)*.994;vec2 b=vP*.5+.5;vec2 d=(b-uHit.xy)/uHit.z;float g=exp(-dot(d,d));h-=uHit.w*g*.5;float f=c.z*.992+abs(uHit.w)*g*1.4;
 float m=smoothstep(0.,.06,min(min(b.x,1.-b.x),min(b.y,1.-b.y)));o=vec4(h*m,v*m,min(f,1.4)*m,0);}`;
