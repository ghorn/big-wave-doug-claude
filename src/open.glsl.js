// Open water on the GPU: the same list of waves as src/sea.js, summed at the corners of the mesh for its shape and again in every pixel for the light. docs/SEA.md counts the cost.
import { NOISE, TONE } from './shaders.js'; import { VIEW_GLSL } from './gust.js'; import { TILE, NW } from './sea.js'; import { COVER_GLSL } from './caps.js'; import { LAYER } from './haze.js';
const f = x => Number.isInteger(x) ? x + '.0' : String(x), GROUPS = NW / 4;
export const SEA_GLSL = `
uniform vec4 uWx[${GROUPS}],uWz[${GROUPS}],uWa[${GROUPS}],uWp[${GROUPS}];uniform float uLift; // kx, kz, height, phase at this instant about the origin; see OpenSea.rest()
vec3 heave(vec2 X,float grain){vec3 d=vec3(0,uLift,0);for(int i=0;i<${GROUPS};i++){vec4 k=sqrt(uWx[i]*uWx[i]+uWz[i]*uWz[i]),p=uWx[i]*X.x+uWz[i]*X.y+uWp[i],a=uWa[i]*(1.-smoothstep(1.,2.2,k*grain)),s=a*sin(p)/k;d-=vec3(dot(s,uWx[i]),-dot(a,cos(p)),dot(s,uWz[i]));}return d;} // waves too short for the mesh there are left to the light
// How the surface leans: Xx Yx Zx Yz Zz as in OpenSea.rest(). a, b: change of X from one pixel to the next, sideways and up; waves finer than that fade, and their mean square slope goes into lost.
// warp: far off, phases of the short waves wander by up to this many radians from place to place. A few waves crossing make a plain lattice; the wandering breaks it up. It is for the light alone, and none is near, where the water must be what the CPU says.
void lean(vec2 X,vec2 a,vec2 b,float warp,out vec3 P,out vec3 Q,out float lost){P=vec3(1,0,0);Q=vec3(0,0,1);lost=0.;float wide=dot(a,a)+dot(b,b); // each wave stands for a fan of headings, so none survives far off just because it runs across the view
 vec4 M=warp*sin((X.x*vec4(7,-4,8,3)+X.y*vec4(3,9,-5,-10))*.02617994); // whole turns in 240 m, the step of the origin
 for(int i=0;i<${GROUPS};i++){vec4 x=uWx[i],z=uWz[i],k=inversesqrt(x*x+z*z),p=x*X.x+z*X.y+uWp[i];if(i>4){p+=M;M=M.yzwx;}vec4 u=x*a.x+z*a.y,v=x*b.x+z*b.y,w=exp(-.2*(u*u+v*v)-.02*wide/(k*k)),h=uWa[i]*w,s=h*sin(p),c=h*cos(p)*k;
  P-=vec3(dot(c,x*x),dot(s,x),dot(c,x*z));Q-=vec3(0.,dot(s,z),dot(c,z*z));h=uWa[i]/k;lost+=.5*dot(h*h,1.-w*w);}Q.x=P.z;}
`;
export const OPEN_VS = `#version 300 es
precision highp float;
${SEA_GLSL}${VIEW_GLSL}
uniform sampler2D uCaps;uniform vec4 uPc; // height of breaking fronts, m
in vec2 aG;uniform mat4 uVP;uniform vec4 uMe,uMf;out vec3 vPos;out vec2 vX; // uMe: cos, sin, half angle, nearest scale | eye x z less the origin, log(1 + R / r0), corners apart as a share of distance
void main(){float r=uMe.w*(exp(aG.y*uMf.z)-1.),a=aG.x*mix(uMe.z,3.1416,exp(-r*.25));vX=uMf.xy+r*vec2(uMe.x*cos(a)-uMe.y*sin(a),uMe.y*cos(a)+uMe.x*sin(a));
 vPos=vec3(vX.x,0,vX.y)+heave(vX,uMf.w*(r+uMe.w));if(uPc.z>.5&&r<uPc.y){vec2 q=polar(vX);vPos.y+=textureLod(uCaps,vec2(q.x,q.y*uPc.x/uPv.z),0.).a*smoothstep(15.,40.,r)*smoothstep(.99,.7,r/uPc.y);} // white water stands up: drawn from 15 m off, where no board is
 gl_Position=uVP*vec4(vPos,1);}`; // positions are measured from an origin near the eye
export const RIPPLE_SEA_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform vec4 uRa[${TILE.n}];uniform vec2 uRe; // waves across p q, slope of each at unit strength, phase
void main(){vec2 u=(vP*.5+.5)*6.28318531,g=vec2(0);float h=0.;for(int i=0;i<${TILE.n};i++){vec4 m=uRa[i];float q=dot(m.xy,u)+m.w,s=m.z*sin(q);g-=s*m.xy*inversesqrt(dot(m.xy,m.xy));h+=m.z*cos(q);}o=vec4(g*uRe.x+uRe.y,h*uRe.x+uRe.y,dot(g,g)*uRe.x*.5);}`;
export const OPEN_FS = `#version 300 es
precision highp float;precision highp int;
in vec3 vPos;in vec2 vX;out vec4 o;
uniform vec3 uSun,uSunCol,uZen,uHor,uDeep,uScat;uniform vec3 uEye;uniform float uExp;uniform sampler2D uEnv,uFoam,uDet,uTile,uGust,uCaps;
uniform vec4 uRi[2];uniform vec4 uRs;     // each copy of the tile: cos and sin over its size, where the origin falls on it | strength of ripples and of the finest, encoding
uniform vec4 uPc;uniform vec2 uPe;uniform vec4 uSe,uSf; // whitecap map; gust encoding | wind, -, haze, half the height of the sea | heading, width of a pixel at 1 m, far whitecaps
uniform mat3x2 uTx[6];                    // from X to pictures: foam twice, foam drawn out along the wind twice, finest ripples twice. LOOKS in src/open.js
${VIEW_GLSL}${SEA_GLSL}${TONE}${LAYER}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
vec3 env(vec3 d,float lod){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod).rgb;} // 512 across: a texel is .0123 rad
${COVER_GLSL}
// White water beyond the reach of single whitecaps: patches that light up and fade, cell by cell, so that a share W of the sea is white. wide: how much of a cell a pixel covers; where that is most of it, only the mean is left.
float flecks(vec2 X,float W,float wide){if(W<=0.||wide>=1.)return W;vec2 p=vec2(uSf.x*X.y-uSf.y*X.x,dot(uSf.xy,X))/vec2(9,4.5);p.x+=.37*floor(p.y);ivec2 c=ivec2(floor(p));uint h=uint(c.x)*0x8da6b343u^uint(c.y)*0xd8163841u;h=(h^(h>>15))*0x7feb352du;h^=h>>13;
 float s=float(h&1023u)/1024.+uPc.w/8.;h=(h^uint(int(s)&63))*0x846ca68bu;h^=h>>14;float a=fract(s)/.35;if(a>1.||float(h&4095u)/4096.>W/(.35*.231))return W*wide;vec2 e=(fract(p)-vec2(.45+.1*float((h>>12)&7u)/7.,.5))/vec2(.45,.36*(.6+.4*a));return mix((1.-.8*a)*(.6+.8*float((h>>16)&255u)/255.)*ss(1.25,.75,dot(e,e)),W,wide);} // 8 s a turn, of which 2.8 white; a lit cell is .231 white on average
// Sparkle: a pixel that holds many small faces still flashes, for only a few of them mirror the sun at a time. A cell of about a pixel lights up for a moment, by its own number; the mean over cells and time is 1.
float flash(vec2 X,float s){ivec2 c=ivec2(floor(X/s));uint h=uint(c.x)*0x8da6b343u^uint(c.y)*0xd8163841u;h=(h^(h>>15))*0x7feb352du;h^=h>>13;float q=.5+.5*sin(6.2831853*float(h&65535u)/65536.+float(2+int(h>>30))*uWp[${GROUPS - 1}].w);q*=q;q*=q;q*=q;return q*5.09;} // the clock is the phase of the shortest wave; .5+.5 sin to the 8th power averages 1/5.09
void main(){
 vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec2 away=normalize(V.xz+1e-6),qa=vec2(-away.y,away.x)*dist*uSf.z,qb=away*dist*uSf.z/sqrt(V.y*V.y+.004);float U=uSe.x;
 vec2 m=polar(vX);vec3 g=(textureLod(uGust,clamp(m,.002,.998),0.).xyz-uPe.y)/uPe.x;float gain=U>0.?pow(clamp(1.+g.y,.15,2.),1.3)*clamp((U*(1.+g.y)-.8)/2.2,.05,1.)/clamp((U-.8)/2.2,.05,1.):0.,Ub=U*(1.+g.z); // OpenSea.gain()
 // ---- how the surface leans, from long waves to the finest ripples. What a pixel cannot show is kept as roughness
 vec3 P,Q;float lost;lean(vX,qa,qb,1.8*ss(40.,150.,dist),P,Q,lost);vec2 rip=vec2(0);float rh=0.,px=length(qa)+length(qb),lat=dist*uSf.z,fine=exp(-lat*lat*60.),near=exp(-px*px*80.); // fine: far off the tile would show its pattern, so there it is only roughness
 for(int i=0;i<2;i++){vec4 R=uRi[i];vec2 q=vec2(R.x*vX.x+R.y*vX.y,R.x*vX.y-R.y*vX.x)+R.zw,dx=vec2(R.x*qa.x+R.y*qa.y,R.x*qa.y-R.y*qa.x),dy=vec2(R.x*qb.x+R.y*qb.y,R.x*qb.y-R.y*qb.x);vec4 T=textureGrad(uTile,q,dx,dy);vec2 s=(T.xy-uRs.w)/uRs.z;rh+=(T.z-uRs.w)/uRs.z;
  lost+=.5*uRs.x*gain*gain*mix(1.,max(0.,T.w*2./uRs.z-dot(s,s)),fine*fine);rip+=vec2(R.x*s.x-R.y*s.y,R.y*s.x+R.x*s.y)*${f(TILE.size)};} // two copies, turned apart: their sum never repeats
 rip*=sqrt(.5*uRs.x)*gain*fine;float g3=gain*sqrt(gain); // centimetre waves answer more strongly
 // the finest ripples, read a little sharper than a pixel, so that the sun sparkles on them
 if(near>.01){vec3 X=vec3(vX,1);vec4 a=textureGrad(uDet,uTx[4]*X,.7*mat2(uTx[4])*qa,.7*mat2(uTx[4])*qb),b=textureGrad(uDet,uTx[5]*X,.7*mat2(uTx[5])*qa,.7*mat2(uTx[5])*qb);vec2 s=((a.xy-.5)+(b.xy-.5))*2.26*sqrt(uRs.y)*g3*near;rip+=vec2(uSf.x*s.x-uSf.y*s.y,uSf.y*s.x+uSf.x*s.y);}
 lost+=uRs.y*g3*g3*(1.-near*near*.7);P.y+=rip.x;Q.y+=rip.y;vec3 n=normalize(cross(Q,P));if(n.y<0.)n=-n;
 float sig=sqrt(lost+.0006);
 // ---- sky. Seen at a low angle only the sides that lean toward us show, so rough water mirrors a higher, darker part of the sky: that is what makes a gust dark
 vec3 Vh=normalize(vec3(V.x,1e-5,V.z));float nv=dot(n,V),lift=lost/(max(nv,0.)+.8*sig);n=normalize(n+Vh*lift+V*max(0.,.02-nv));nv=max(dot(n,V),.02);
 vec3 R=reflect(-V,n);float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sig))/(1.+22.7*pow(sig,1.5));
 vec3 light=mix(uHor,uZen,.45)+uSunCol*max(uSun.y,0.)*.75,sky=env(vec3(R.x,abs(R.y)+.01,R.z),clamp(log2(sig*2.2/.0123),0.,6.));
 // ---- what comes back out of the water: dark straight down, green where the sun shines through the top of a crest
 float top=clamp((vPos.y-uLift)*.5/(.35+uSe.w)+.5,0.,1.),thin=top*top*(1.-.6*n.y),back=pow(max(dot(-V,normalize(uSun+vec3(0,.12,0))),0.),3.);
 vec3 body=uDeep*(.35+light)+uScat*light*(.045+.10*thin)+uScat*uSunCol*(.03+.55*back)*thin;if(R.y<0.)sky=mix(sky,body*2.,ss(0.,-.3,R.y));
 // ---- sun: the share of small faces that happen to mirror it
 vec3 H=normalize(uSun+V);float hn=max(dot(n,H),1e-3),v2=lost+.0012,tn=(1./(hn*hn)-1.)/(2.*v2),spec=(.02+.98*pow(1.-max(dot(V,H),0.),5.))*exp(-min(tn,60.))/(6.2832*v2)/(4.*nv*hn*hn*hn*hn);
 if(spec>.003){float l=log2(max(lat,1e-4)*1.4),b=exp2(floor(l)),few=(1.-near)*clamp(3.*length(qa)/length(qb),0.,1.)*ss(.002,.012,lost);if(few>.01)spec*=mix(1.,mix(flash(vX,b),flash(vX,2.*b),l-floor(l)),few);} // seen at a low angle a pixel holds too many to tell apart
 vec3 c=mix(body,sky,F)+uSunCol*min(spec*1.6,9.)*ss(-.02,.1,dot(n,uSun));
 // ---- foam
 float r=length(vX-uPv.xy),hot=0.,D=0.,fresh=0.,all=cover(Ub)*uSf.w;
 if(uPc.z>.5){float w=ss(.99,.55,r/uPc.y);if(w>0.){vec2 q=polar(vX+rip*4.);vec4 k=textureLod(uCaps,vec2(q.x,q.y*uPc.x/uPv.z),0.);hot=k.r*w;D=k.g*w;fresh=k.b;}all*=1.-w;}if(all>0.)all=flecks(vX,all,ss(.1,.9,max(lat/9.,length(qb)/4.5)));
 vec4 f1=vec4(0),f2=f1;float foam=0.,solid=0.,windy=ss(12.,20.,Ub);
 if(D>.02||windy>0.||hot>.01){vec3 X=vec3(vX,1);f1=textureGrad(uFoam,uTx[0]*X+.03*rip,mat2(uTx[0])*qa,mat2(uTx[0])*qb);f2=textureGrad(uFoam,uTx[1]*X+.02*rip,mat2(uTx[1])*qa,mat2(uTx[1])*qb);
  float lace=clamp(f1.r*.62+f2.r*.42+.18*f1.a,0.,1.),far=ss(.08,.5,lat);float th=1.-.72*D;foam=mix(ss(th-.14,th+.26,lace)*ss(0.,.12,D)*mix(.34,.80,D*D)*(.65+.7*(f2.g-.2)),D*.55,far);solid=mix(ss(.35,.80,hot*1.1+.9*(lace-.55)),hot*.8,far); // share of lace above th is about D: measured on the picture
  if(windy>0.){float s=textureGrad(uFoam,uTx[2]*X,mat2(uTx[2])*qa,mat2(uTx[2])*qb).r*.7+textureGrad(uFoam,uTx[3]*X,mat2(uTx[3])*qa,mat2(uTx[3])*qb).r*.5;float a=ss(.62,1.25,s+.10*windy)*(.25+.95*ss(.30,.75,lace));a*=.15+.85*ss(-.5,.9,sin(dot(vX,vec2(.0523599,.0261799))+2.*sin(dot(vX,vec2(-.0261799,.0261799)))));foam=max(foam,windy*.24*mix(a,.09,ss(30.,260.,dist)));} // foam drawn out along the wind
 }
 c=mix(c,(uScat*1.1+vec3(.05,.07,.08))*light,.28*D*fresh*(1.-foam)); // bubbles under a fresh patch
 float a=max(max(foam,solid),all);if(a>.001){float nl=max(dot(n,uSun),0.);vec3 w=mix(vec3(.72,.80,.82),vec3(.94,.95,.96),max(solid,.5*fresh))*(mix(uHor,uZen,.45)*(.70+.30*n.y)+uSunCol*(.30+.62*nl))*(.86+.20*f2.a);c=mix(c,w,a);}
 float fog=1.-exp(-pow(dist*layer(0.,uEye.y,150.)/mix(16000.,5200.,uSe.z),1.3));c=mix(c,env(normalize(vec3(-V.x,.012,-V.z)),1.5),clamp(fog,0.,1.));
 o=vec4(tone(c),1);}`;
