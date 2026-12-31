// Open water on the GPU: the same list of waves as src/sea.js, summed at the corners of the mesh for its shape and again in every pixel for the light. docs/SEA.md counts the cost.
import { STAND_GLSL } from './stand.js'; import { shadedVS, shadedFS } from './clouds.glsl.js'; import { TONE, FOAM_FS } from './shaders.js'; import { VIEW_GLSL } from './gust.js'; import { TILE, NW } from './sea.js'; import { COVER_GLSL, BEYOND_GLSL } from './caps.js'; import { AIR } from './haze.js'; import { SWITCH_GLSL, HEX_GLSL, HEX } from './hex.js';
const f = (x: number) => Number.isInteger(x) ? x + '.0' : String(x), GROUPS = NW / 4;
// Foam left on open water, a tile some 4.5 m across: r a web of thin walls round holes of 0.05 to 0.3 m, made even, so that the share 1 - v of it lies above v; g bubbles; a billows. Not the foam of the breaks, which is thicker and whose walls fall apart into dots where little of it is left.
export const LACE_FS = FOAM_FS.slice(0, FOAM_FS.indexOf('void main()')) + `
void main(){vec2 u=vP*.5+.5,w=u+.065*vec2(fb(u,12.)-.5,fb(u+.37,12.)-.5)+.023*vec2(fb(u,48.)-.5,fb(u+.71,48.)-.5),a=cell(w,14.),b=cell(w+.13,34.),c=cell(w+.31,86.);float v1=fb(u+.5,10.),v2=fb(u+.21,22.),fine=fb(u,120.);
 float s=exp(-(a.y-a.x)/(.10+.25*v1))*(.45+1.1*v2)+.8*exp(-(b.y-b.x)/(.12+.3*v2))*(.05+2.4*(1.-v1)*v2)+.35*exp(-(c.y-c.x)/.25)*(.3+v2)+.35*(fine-.45)+.5*(v2-.45);
 float e=(s-.766)/(.395+.12*(s-.766)),q=0.,n=20.;for(int i=0;i<3;i++){q+=(1.-cell(w+float(i)*.17,n).x)*(i==0?.55:i==1?.3:.15);n*=2.1;}o=vec4(1./(1.+exp(-1.5976*e-.07056*e*e*e)),1.-cell(u,190.).x,0,clamp(q,0.,1.));}`;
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
uniform highp sampler2D uCaps;uniform vec4 uPc; // height of breaking fronts, m
in vec2 aG;uniform mat4 uVP;uniform vec4 uMe,uMf;uniform vec4 uSf;uniform vec2 uRow;out vec3 vPos;out vec2 vX;out float vRow; // uRow: the origin along and across the wind. vRow: how much of a wind streak runs here, in uneven rows some metres apart that come and go; slow enough for the corners of the mesh. uMe: cos, sin, half angle, nearest scale | eye x z less the origin, log(1 + R / r0), corners apart as a share of distance
void main(){float r=uMe.w*(exp(aG.y*uMf.z)-1.),a=aG.x*mix(uMe.z,3.1416,exp(-r*.25));vX=uMf.xy+r*vec2(uMe.x*cos(a)-uMe.y*sin(a),uMe.y*cos(a)+uMe.x*sin(a));
 vPos=vec3(vX.x,0,vX.y)+heave(vX,uMf.w*(r+uMe.w));if(uPc.z>.5&&r<uPc.y){vec2 q=polar(vX);vPos.y+=textureLod(uCaps,vec2(q.x,q.y*uPc.x/uPv.z),0.).a*smoothstep(15.,40.,r)*smoothstep(.99,.7,r/uPc.y);} // white water stands up: drawn from 15 m off, where no board is
 vRow=0.;if(r<150.){float x=dot(uSf.xy,vX)+uRow.x,y=uSf.x*vX.y-uSf.y*vX.x+uRow.y,a=sin(.05*x+.31*y);vRow=.75*smoothstep(.1,1.1,.5*sin(1.7*y+.9*a+.7*sin(.07*x))+.3*sin(.63*y-.05*x+1.2*sin(.06*x))+.35*sin(.03*x+2.*a-.43*y))*smoothstep(-.9,1.2,sin(.07*x+2.3*y)+.7*sin(.11*x-1.1*y+2.*a));}
 gl_Position=uVP*vec4(vPos,1);}`; // positions are measured from an origin near the eye
export const RIPPLE_SEA_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform vec4 uRa[${TILE.n}];uniform vec2 uRe; // waves across p q, slope of each at unit strength, phase
void main(){vec2 u=(vP*.5+.5)*6.28318531,g=vec2(0);float h=0.;for(int i=0;i<${TILE.n};i++){vec4 m=uRa[i];float q=dot(m.xy,u)+m.w,s=m.z*sin(q);g-=s*m.xy*inversesqrt(dot(m.xy,m.xy));h+=m.z*cos(q);}o=vec4(g*uRe.x+uRe.y,h*uRe.x+uRe.y,dot(g,g)*uRe.x*.5);}`;
export const OPEN_FS = `#version 300 es
precision highp float;precision highp int;${SWITCH_GLSL}in vec3 vPos;in vec2 vX;in float vRow;out vec4 o;
${STAND_GLSL}
uniform vec3 uSun,uSunCol,uZen,uHor,uDeep,uScat;uniform vec3 uEye;uniform float uExp;uniform highp sampler2D uEnv,uTile,uGust,uCaps;uniform sampler2D uFoam,uDet;
uniform vec4 uRi[4];uniform vec4 uRs;     // ripples, finest ripples: cos and sin over the tile's size, then where the origin lies among the hexagons: part of a cell, whole cells | strength of ripples and of the finest, encoding
uniform vec4 uPc;uniform vec2 uPe;uniform vec4 uSe,uSf; // whitecap map; gust encoding | wind, where the water ends (0: do not fade), haze, half the height of the sea | heading, width of a pixel at 1 m, far whitecaps
uniform mat3x2 uTx[5];                    // from X to pictures: foam twice, foam drawn out along the wind, finest ripples twice. LOOKS in src/open.js
${VIEW_GLSL}${SEA_GLSL}${TONE}${AIR}${HEX_GLSL}
// The tiles without their grid. patchOf(): the hexagons of src/hex.js; p in tiles from the origin, at: where the origin lies among the hexagons. Three weights whose squares add up to 1, and each hexagon's number.
vec3 patchOf(vec2 p,vec4 at,out vec2 f,out ivec2 c,out bool up){vec2 k=${f(HEX.cells)}*vec2(p.x-.57735027*p.y,1.15470054*p.y)+at.xy,i=floor(k);f=k-i;c=ivec2(i)+ivec2(at.zw);up=f.x+f.y<1.;vec3 w=max((up?vec3(1.-f.x-f.y,f.x,f.y):vec3(f.x+f.y-1.,1.-f.y,1.-f.x))-${f(HEX.cut)},0.);w*=w;return w/length(w);}
ivec2 corner(int i,bool up){return i==0?(up?ivec2(0):ivec2(1)):i==1?ivec2(1,0):ivec2(0,1);}
vec2 inside(vec2 e){return vec2(e.x+.5*e.y,.8660254*e.y)*${f(+(1 / HEX.cells).toFixed(8))};} // from a hexagon's middle, in tiles
// bent(): the rows of a grid bent, no read more; it comes back after 64 tiles. The gradients leave the bend out, it draws the tile out by a third at most. k: how far across, in tiles; the streaks, 33 m long and 2.3 m wide, take more and turn by 6 degrees at most.
vec2 bent(vec2 p,float k){vec4 x=fract(p.yxyx*vec4(.140625,.171875,.359375,-.296875)+vec4(0,0,.16,.16))-.5;x*=8.-16.*abs(x);return p+vec2(.30,k)*x.xy+.07*x.zw;}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
vec3 env(vec3 d,float lod){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod).rgb;} // 512 across: a texel is .0123 rad
${COVER_GLSL}${BEYOND_GLSL}
// White water beyond the reach of single whitecaps: patches that light up and fade, cell by cell, so that a share W of the sea is white. foot: what a pixel covers, over what the smallest cell holds. Where that is more than 1 the cells are larger and fainter, and faint white shows brighter than its share: less of it keeps the picture as white as among single whitecaps (tests/browser/sea.mjs)
// and more of them lit, but fainter: single flecks run together with distance into a pale tone. The mean stays W.
float lit(vec2 p,float W,float most,int n){float A=W*44.2/min(1.,most);p.x+=.37*floor(p.y);ivec2 c=ivec2(floor(p));uint h=uint(c.x+n*7919)*0x8da6b343u^uint(c.y)*0xd8163841u;h=(h^(h>>15))*0x7feb352du;h^=h>>13;
 float s=float(h&1023u)/1024.+uPc.w/8.;h=(h^uint(int(s)&63))*0x846ca68bu;h^=h>>14;float a=fract(s)/.5;if(a>1.||float(h&4095u)+.5>4096.*most)return 0.;float r=float((h>>12)&15u)/15.,q=.18+.28*r*r;vec2 e=fract(p)-mix(vec2(q),vec2(1.-q),vec2(float((h>>16)&15u),float((h>>20)&15u))/15.);
 float v=e.x/q,w=ss(.1,.75,.5+.32*sin(4.3*v+float(h>>24))+.3*sin(9.7*v+float(h>>20)))*(1.-.65*min(1.,v*v));e.y+=q*(.16*sin(3.*v+float(h>>24))+.12*sin(8.*v+float(h>>20)));e/=q*vec2(1.,.8*(.6+.4*a));A*=(1.-.8*a)*(.6+.8*float((h>>24)&15u)/15.)*ss(1.4,.6,dot(e,e))*w;return A;} // + .5: or a cell whose number is 0 is lit whatever W is, and what rounding leaves of W close to the eye laid white strips on the water there. w: torn along its length and thin at the ends, or it is a flat dash from low down. 8 s a turn, of which 4 white; a lit cell is .0453 white on average
float fleck(vec2 p,float W,int n){float most=W*44.2*exp2(float(2*n));return mix(W,lit(p,W,most,n),inversesqrt(max(1.,most)));} // many in one cell: what is left of their differences
// They come in groups, as single whitecaps do: evenly spread they stood like a printed cloth from high up. A number of its own for every 47 m, smooth between them: 3 u^2, whose mean is 1, so the share stays W. Far off they fade.
float groups(vec2 p){p=mat2(.0178,.0117,-.0117,.0178)*p;ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);uvec4 h=(uvec4(i.x,i.x+1,i.x,i.x+1)*0x8da6b343u)^(uvec4(i.y,i.y,i.y+1,i.y+1)*0xd8163841u);h=(h^(h>>15))*0x7feb352du;h^=h>>13;h*=0x846ca68bu;vec4 u=vec4(h>>16)/65536.;u*=3.*u;vec2 a=mix(u.xz,u.yw,f.x);return mix(a.x,a.y,f.y);}
float flecks(vec2 X,float W,float foot,float size){float l=max(0.,log2(foot));W*=.75;if(W<=0.||l>=5.)return W;vec2 p=vec2(uSf.x*X.y-uSf.y*X.x,dot(uSf.xy,X))/(vec2(6,3)*size);float all=W;W*=mix(groups(X),1.,ss(.8,3.2,l));int n=int(l);float m=exp2(-float(n)),u=l-float(n),v=0.;v=fleck(p*m,W,n)*(1.-u);if(u>0.)v+=fleck(p*m*.5,W,n+1)*u;return mix(v,all,ss(3.,5.,l));}
// Sparkle: a pixel that holds many small faces still flashes, for only a few of them mirror the sun at a time. A cell of about a pixel lights up for a moment, by its own number; the mean over cells and time is 1.
float flash(vec2 X,float s){ivec2 c=ivec2(floor(X/s));uint h=uint(c.x)*0x8da6b343u^uint(c.y)*0xd8163841u;h=(h^(h>>15))*0x7feb352du;h^=h>>13;float q=.5+.5*sin(6.2831853*float(h&65535u)/65536.+float(1+int(h>>31))*uWp[${GROUPS - 1}].w);q*=q;q*=q;q*=q;return q*5.09;} // the clock is the phase of the shortest wave; .5+.5 sin to the 8th power averages 1/5.09
void main(){
 vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec2 away=normalize(V.xz+1e-6),qa=vec2(-away.y,away.x)*dist*uSf.z,qb=away*dist*uSf.z/sqrt(V.y*V.y+.004);float U=uSe.x;
 vec2 m=polar(vX);vec3 g=(textureLod(uGust,clamp(m,.002,.998),0.).xyz-uPe.y)/uPe.x;float gain=U>0.?pow(clamp(1.+g.y,.15,2.),1.3)*clamp((U*(1.+g.y)-.8)/2.2,.05,1.)/clamp((U-.8)/2.2,.05,1.):0.,Ub=U*(1.+g.z); // OpenSea.gain()
 // ---- how the surface leans, from long waves to the finest ripples. What a pixel cannot show is kept as roughness
 vec3 P,Q;float lost;lean(vX,qa,qb,1.8*ss(40.,150.,dist),P,Q,lost);vec2 rip=vec2(0);float px=length(qa)+length(qb),lat=dist*uSf.z,fine=exp(-lat*lat*60.),near=exp(-px*px*80.); // fine: far off the tile would show its pattern, so there it is only roughness
 vec2 f,dx,dy;ivec2 c0;bool up;{vec4 R=uRi[0];vec3 w=patchOf(vec2(R.x*vX.x+R.y*vX.y,R.x*vX.y-R.y*vX.x),uRi[1],f,c0,up);float left=0.;dx=vec2(R.x*qa.x+R.y*qa.y,R.x*qa.y-R.y*qa.x);dy=vec2(R.x*qb.x+R.y*qb.y,R.x*qb.y-R.y*qb.x);
  for(int i=0;i<3;i++)if(w[i]>0.){ivec2 k=corner(i,up);vec4 T=textureGrad(uTile,hexAt(c0+k)+inside(f-vec2(k)),dx,dy);vec2 s=(T.xy-uRs.w)/uRs.z;
   left+=w[i]*w[i]*max(0.,T.w*2./uRs.z-dot(s,s));rip+=w[i]*vec2(R.x*s.x-R.y*s.y,R.y*s.x+R.x*s.y)*${f(TILE.size)};}
  lost+=uRs.x*gain*gain*mix(1.,left,fine*fine);} // one read and a half on average. Two copies turned apart still came back every 16 m, each on its own
 rip*=sqrt(uRs.x)*gain*fine;float g3=gain*sqrt(gain); // centimetre waves answer more strongly
 // the finest ripples, read a little sharper than a pixel, so that the sun sparkles on them
 if(IF_RIPPLES&&near>.01){vec3 X=vec3(vX,1);vec2 a=vec2(0),da=.7*mat2(uTx[3])*qa,db=.7*mat2(uTx[3])*qb;vec4 b=textureGrad(uDet,bent(uTx[4]*X,.3),.7*mat2(uTx[4])*qa,.7*mat2(uTx[4])*qb);vec4 R=uRi[2];vec3 w=patchOf(vec2(R.x*vX.x+R.y*vX.y,R.x*vX.y-R.y*vX.x),uRi[3],f,c0,up);
  for(int i=0;i<3;i++)if(w[i]>0.){ivec2 k=corner(i,up);a+=w[i]*(textureGrad(uDet,hexAt(c0+k)+inside(f-vec2(k)),da,db).xy-.5);}vec2 s=(a+(b.xy-.5))*2.26*sqrt(uRs.y)*g3*near;rip+=vec2(uSf.x*s.x-uSf.y*s.y,uSf.y*s.x+uSf.x*s.y);}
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
 if(spec>.003)spec*=sunny(vPos);if(spec>.003){float few=exp(-150.*lat*lat)*(1.-near)*clamp(3.*length(qa)/length(qb),0.,1.)*ss(.002,.012,lost);if(few>.02){float l=log2(max(lat,1e-4)*1.4),b=exp2(floor(l));spec*=mix(1.,mix(flash(vX,b),flash(vX,2.*b),l-floor(l)),few);}} // far off, or at a low angle, a pixel holds too many to tell apart: they run together into a smooth bright path
 vec3 c=mix(body,sky,F)+uSunCol*min(spec*1.6,9.)*ss(-.02,.1,dot(n,uSun));
 // ---- foam
 float r=length(vX-uPv.xy),hot=0.,D=0.,fresh=0.,all=IF_CAPS?cover(Ub)*uSf.w:0.;
 if(uPc.z>.5){float w=ss(1.,.99,r/uPc.y);if(w>0.){vec2 q=polar(vX+rip*.6);vec4 k=textureLod(uCaps,vec2(q.x,q.y*uPc.x/uPv.z),0.);hot=k.r*w;D=k.g*w;fresh=k.b;}all*=beyond(r);}if(all>0.){float z=uPc.z<.5?1.:r<uCapR.y?.33:r<uCapR.z?.6:1.;all=flecks(vX,all,max(lat/1.1,length(qb)/2.)/z,z);} // where only the short ones are missing, they are small.
 vec4 f1=vec4(.5,.72,0,.72),f2=f1;float foam=0.,solid=0.;vec3 X1=vec3(vX,1);
 if(IF_FOAM&&vRow>.02&&dist<130.){float windy=ss(9.4,17.,Ub)*ss(130.,50.,dist),row=vRow-.35*(1.-windy);if(windy>0.&&row>.02){vec4 k=textureGrad(uFoam,bent(uTx[2]*X1,1.1),mat2(uTx[2])*qa,mat2(uTx[2])*qb);float th=1.-.55*row;foam=ss(th-.15,th+.40,k.r)*(.07+.11*windy)*ss(0.,.2,windy)*(.4+.9*k.g);}} // streaks: foam that the wind has drawn out into long thin lace. Between the rows nothing is read
 if(D>.01){float far=ss(.08,.4,max(lat,.4*length(qb)));if(far<1.){f1=textureGrad(uFoam,bent(uTx[0]*X1,.3)+.004*rip,mat2(uTx[0])*qa,mat2(uTx[0])*qb);if(IF_FOAM)f2=textureGrad(uFoam,bent(uTx[1]*X1,.3)+.006*rip,mat2(uTx[1])*qa,mat2(uTx[1])*qb);} // far off only the mean shows, and nothing is read
  float lace=f1.r+.3*f2.r-.15,th=1.-D,tone=.62+.28*D; // the share of lace above th is D. So foam that ages opens holes and its walls thin out; it does not go grey
  foam=max(foam,mix(ss(th-.06,th+.06,lace)*(.55+.6*ss(0.,.3,lace-th))*ss(0.,.05,D),D,far)*tone*(.7+.4*f2.g));solid=mix(ss(.3,.62,hot+.55*(lace-.5)),hot,far);}
 c=mix(c,(uScat*1.1+vec3(.05,.07,.08))*light,.28*D*fresh*(1.-foam)); // bubbles under a fresh patch
 float a=max(max(foam,solid),all);if(a>.001){float nl=max(dot(n,uSun),0.);vec3 w=mix(vec3(.72,.80,.82),vec3(.94,.95,.96),max(solid,.5*fresh))*(mix(uHor,uZen,.45)*(.70+.30*n.y)+uSunCol*(.30+.62*nl))*(D>.01?.86+.20*f1.a:.96);c=mix(c,w,a);}
 vec3 T=clearness(uSe.z,dist,vPos.y,uEye.y);if(T.r<.9985){float dn=ss(.45,.95,V.y);vec3 hz=vec3(0);if(dn<1.)hz=env(normalize(vec3(-V.x,.012,-V.z)),1.5)*(1.-dn);if(dn>0.)hz+=env(normalize(vec3(uSun.z,.012,-uSun.x)),3.)*dn;c=mix(hz,c,T);} // as HAZE in src/haze.js: straight down every direction meets, and the horizon's colours stood as a star of rays under the eye. Close by there is no haze, and nothing is read
 o=vec4(tone(c),uSe.y>0.?ss(.98,.67,r/uSe.y):1.);}`; // from high up the end of the mesh would show: its last third fades into the sea that the sky shader paints
export const OPEN_LIT_VS = shadedVS(OPEN_VS, 'vPos.xz'), OPEN_LIT_FS = shadedFS(OPEN_FS); // in the shadows of the clouds
