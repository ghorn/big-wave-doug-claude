// The view from below the surface: the same wave mesh seen from its wet side, a patch of seafloor round the eye, bubbles under the whitewater, and murk behind it all.
// Compiled on the first dive. Not a light simulation: light is dimmed for depth below still water, and shadows of waves and foam are left out.
import { HEX_GLSL, MEAN } from './hex.js'; import { FLOOR_GLSL } from './floor.glsl.js'; import { SURFACE, NOISE, TONE } from './shaders.js'; import { LM } from './layout.js';
const N = 73, STEP = 1.6; // seafloor patch: vertices along a side, metres apart
export function patchMesh() { const v = new Float32Array(N * N * 3), ix = []; for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i - (N >> 1), b = j - (N >> 1), s = Math.max(Math.abs(a), Math.abs(b)); v[k++] = a * STEP * (1 + (s / 22) ** 2); v[k++] = b * STEP * (1 + (s / 22) ** 2); v[k++] = STEP * (1 + 3 * (s / 22) ** 2); if (i < N - 1 && j < N - 1) { const q = j * N + i; ix.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); } } return { v, index: new Uint16Array(ix), n: ix.length }; }
export const patchAt = eye => [0, 2].map(i => Math.round(eye[i] / STEP) * STEP); // whole steps, so the bottom does not swim as the eye moves
const SEA = `uniform sampler2D uFoam;
uniform vec3 uEye,uSun,uSunCol,uZen,uHor,uDeep,uScat,uAbs;uniform float uExp;uniform vec4 uSea; // murk, depth of the eye, time, L
const vec3 GREEN=vec3(.75,1.,1.2); // what floats in murky water takes blue first
vec3 down(float D){return (mix(uHor,uZen,.45)*.8+uSunCol*.8*uSun.y)*exp(-(uAbs+uSea.x*GREEN)*1.2*6.*(1.-exp(-max(D,0.)/6.)));} // daylight left at a depth; it levels off, or nothing could be seen under a big wave
vec3 sunIn(){return vec3(uSun.xz*.75,sqrt(1.-.5625*(1.-uSun.y*uSun.y))).xzy;}
vec3 loss(){return uAbs*.8+uSea.x*GREEN*.7;} // per metre along a line of sight
vec3 murk(vec3 d){vec3 S=sunIn();float up=d.y*min(uSea.y,1./loss().g);return (uScat*1.15+uDeep*1.5+uSea.x*vec3(.30,.24,.17))*down(uSea.y-up)*(.62+.30*d.y+.9*pow(max(dot(d,S),0.),5.));} // water without end in direction d
float shafts(vec3 d){vec3 S=sunIn(),X=normalize(cross(S,vec3(0,0,1))),Y=cross(S,X);float an=atan(dot(d,Y),dot(d,X))*.15915494; // beams spread from the sun's place
 return 1.+2.2*(texture(uFoam,vec2(an*2.,uSea.z*.012)).b*texture(uFoam,vec2(an*3.+.4,-uSea.z*.017)).b-.25)*max(dot(d,S),0.)*exp(-.12*uSea.y);}
vec3 through(vec3 c,vec3 d,float dist){return mix(murk(d)*shafts(d),c,exp(-loss()*dist));}`;
export const MURK_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform mat4 uInv;
${SEA}${TONE}
void main(){vec4 a=uInv*vec4(vP,1,1);vec3 d=normalize(a.xyz/a.w);o=vec4(tone(murk(d)*shafts(d)),1);}`;
export const CEIL_FS = `#version 300 es
precision highp float;precision highp int;in vec3 vPos;in vec3 vN;in vec3 vT;in vec4 vUV;in vec4 vS;in vec4 vK;in vec4 vF;in vec4 vQ;out vec4 o;uniform highp sampler2D uEnv;uniform sampler2D uDet;
${SEA}${TONE}${HEX_GLSL}
const vec4 HALF=${MEAN.half};
vec3 env(vec3 d,float lod){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod).rgb;}
void main(){vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec2 uv=vUV.xy;float lk=1./sqrt(uSea.w/10.),t=uSea.z;
 vec2 s=(hex(uDet,uv*.047*lk+vec2(.013,.007)*t*lk,HALF).xy-.5)*.9+(hex(uDet,uv.yx*.171*lk-vec2(.021,.015)*t,HALF).xy-.5)*.7;s*=.42*exp(-dist/60.);
 vec3 Nn=normalize(vN),n=normalize(Nn-s.x*vT-s.y*normalize(vec3(0,0,1)-Nn*Nn.z));if(dot(Nn,V)<0.)n=-n;float ci=max(dot(n,V),.03);n=normalize(n+V*(ci-dot(n,V)));
 float k=1.-1.7769*(1.-ci*ci);vec3 c=murk(reflect(-V,n)); // past the edge of the window the surface is a mirror
 if(k>0.){float ct=sqrt(k);vec3 T=normalize(-1.333*V+(1.333*ci-ct)*n);float F=.02+.98*pow(1.-ct,5.);vec3 q=T.y>0.?env(T,1.)+uSunCol*7.*smoothstep(.996,.9995,dot(T,uSun)):vec3(0);c=mix(mix(murk(-V)*1.6,q,smoothstep(-.12,.1,T.y)),c,F);}
 float f=clamp(max(vK.w*1.25,vF.x*.75),0.,1.);
 if(f>.01){vec4 a=texture(uFoam,uv*.045*lk+.02*s),b=texture(uFoam,uv.yx*.15*lk+.4);float h=a.r*.55+a.a*.5+b.r*.35,m=smoothstep(1.05-f,1.45-f,h+.1);c=mix(c,down(0.)*vec3(.62,.74,.76)*(.30+.65*b.a*a.b+.35*a.a),m*.96);}
 o=vec4(tone(through(c,-V,dist)),1);}`;
export const BED_VS = `#version 300 es
precision highp float;precision highp int;
${FLOOR_GLSL}
in vec3 aG;uniform mat4 uVP;uniform vec2 uPatch;out vec3 vPos;out vec3 vN;out vec4 vG; // aG: x z spacing, from uPatch
void main(){vec2 p=uPatch+aG.xy;float e=aG.z,l=log2(e);vec4 g=floorRead(p,l);vN=vec3(g.x-floorRead(p+vec2(e,0),l).x,e,g.x-floorRead(p+vec2(0,e),l).x);vG=g;vPos=vec3(p.x,g.x,p.y);gl_Position=uVP*vec4(vPos,1);}`;
export const BED_FS = `#version 300 es
precision highp float;precision highp int;in vec3 vPos;in vec3 vN;in vec4 vG;out vec4 o;uniform sampler2D uDet;
${FLOOR_GLSL}${SEA}${TONE}${HEX_GLSL}
const vec4 HALF=${MEAN.half};
void main(){vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec2 m=floorMap(vPos.xz);float lod=log2(max(length(dFdx(vPos.xz)),length(dFdy(vPos.xz)))+1e-4),t=uSea.z,D=max(-vPos.y,0.);floorFine=textureLod(uFloorT,(m+.5)/128.,max(lod,0.)).rg;
 vec3 n=normalize(vN);float w=hex(uDet,m*.061+vec2(.017,.009)*t,HALF).b+hex(uDet,m.yx*.083-vec2(.013,.021)*t,HALF).b-1.,net=1.+(exp(-9.*w*w)/.61-1.)*.6*exp(-.13*D)*max(n.y,0.); // light gathered by the ripples above
 o=vec4(tone(through(floorAlbedo(vG,vPos.xz,lod)*down(D)*(.35+.65*max(n.y,0.))*net,-V,dist)),1);}`;
// Air driven down where the lip lands and carried along under the roller. Stateless, like the spray: every puff leaves at its own moment of the break clock.
export const BUBBLE_COUNT = 1500;
export const BUBBLE_VS = `#version 300 es
${SURFACE}
${NOISE}
in vec2 aQ;uniform mat4 uVP;uniform vec3 uRight,uUp,uEye;uniform vec4 uP;out float vNear;out vec2 vQ;out vec4 vC; // z0 z1 depth of the bottom, -
void main(){vec4 w=uW[1],v=uV[1];float id=float(gl_InstanceID)*1.37+v.w*7.1,L=w.y,h=h11(id),g=h11(id+2.3),r=h11(id+5.1),q=h11(id+8.9),z=mix(uP.x,uP.y,(float(gl_InstanceID)+h)/${f1(BUBBLE_COUNT)});gl_Position=vec4(2,2,2,1);vQ=vec2(0);vC=vec4(0);vNear=0.;
 J j=clockLite(1,z);float te=v.z+7.*g*g,age=j.tau-te,life=1.6+2.4*r;if(age<0.||age>life||j.open>.5)return;float a=age/life;
 float row=rowOf(te,v.z);vec4 s=atlas0(${LM.cave}+16,row,j.m);float xm=blendXY(META,row,j.m).x,sp=sqrt(9.81*L);
 vec3 p=vec3(j.xr+L*(xm+s.x-.1*q)+(.42*age-.05*age*age)*L,0.,z+(q-.5)*.3*L);p.y=max(-L*(.05+(.10+.30*r)*sin(3.1416*min(1.,pow(a,.6)))),-uP.z+.3);
 float R=L*(.016+.075*q*q)*(.5+1.1*a);vNear=ss(1.5*R,6.*R,length(p-uEye));vQ=aQ;vC=vec4(p.y,a,h,r);p+=(uRight*aQ.x+uUp*aQ.y)*R;gl_Position=uVP*vec4(p,1);}`;
export const BUBBLE_FS = `#version 300 es
precision highp float;in float vNear;in vec2 vQ;in vec4 vC;out vec4 o;uniform vec2 uView;uniform mat4 uInv;
${SEA}${TONE}
void main(){float r=dot(vQ,vQ);if(r>1.)discard;vec4 n=texture(uFoam,vQ*.11+vC.zw*7.);float a=(1.-r)*smoothstep(.45,1.05,n.a*.75+n.g*.55+.5*(1.-r)-.25*vC.y)*smoothstep(0.,.1,vC.y)*(1.-vC.y)*vNear;
 vec4 q=uInv*vec4(gl_FragCoord.xy/uView*2.-1.,1,1);vec3 d=normalize(q.xyz/q.w);float dist=1./gl_FragCoord.w;o=vec4(tone(through(down(uSea.y+uEye.y-vC.x)*vec3(.55,.66,.68)*(.5+.7*n.a),d,dist))*a,a)*.85;}`;
function f1(x) { return x.toFixed(1); }
