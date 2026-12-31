// A sculpted rider: his maps, and the light on skin, eyes and hair that go with them. The maps are made by tools/models/; the mesh carries the place of every corner on them (Packed.uv in body.js).
// Nothing here moves him: bones, moods and poses are those of body.js.
import type { Uniforms } from '../draw.js'; import { BI, qmul, qconj, SHADOW } from './body.js';
export interface Maps { use(u: Uniforms, q: number[][]): void; dispose(): void }
// 13 skin of the head with maps, 15 of arms and legs, which share theirs left and right, 14 the ball of the eye, 16 hair on cards, 17 lashes on cards
export const SCULPTED = { skin: 13, eye: 14, limb: 15, hair: 16, lash: 17 };
const UNITS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13]; // of the graphics chip: 0 is his print
// The hairs of a card: four cards side by side, across and from root to tip. Drawn here, in a few ms, so that nothing has to be fetched for it.
export function strands(w = 256, h = 64): Uint8Array<ArrayBuffer> {
  const o = new Uint8Array(w * h); let s = 5; const rnd = () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0; return ((s ^ s >>> 14) >>> 0) / 4294967296; }, q = w / 4;
  for (let c = 0; c < 4; c++) for (let i = 0; i < 15; i++) { const x0 = c * q + 4 + rnd() * (q - 8), lean = (rnd() - 0.5) * 16, bow = (rnd() - 0.5) * 10, end = 0.55 + 0.45 * rnd(), r0 = 1.0 + 0.7 * rnd(); for (let y = 0; y < h; y++) { const t = y / (h - 1); if (t > end) break; const x = x0 + lean * t + bow * t * t, r = r0 * (1 - 0.75 * t / end); for (let k = Math.max(c * q, Math.floor(x - 2)); k <= Math.min(c * q + q - 1, Math.ceil(x + 2)); k++) { const a = Math.max(0, Math.min(1, r + 0.5 - Math.abs(k + 0.5 - x))); o[y * w + k] = Math.max(o[y * w + k], a * 255); } } }
  return o;
}
const texture = (gl: WebGL2RenderingContext, wrap: number) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
// name: the beginning of the names of his three pictures in data/
export async function fetchMaps(gl: WebGL2RenderingContext, name: string): Promise<Maps> {
  const pics = await Promise.all(['skin', 'normal', 'light', 'body-skin', 'body-normal', 'body-light', 'cloth-normal', 'cloth-light', 'cloth-move'].map(async k => { const r = await fetch(new URL(`../../data/${name}-${k}.webp`, import.meta.url)); if (!r.ok) throw new Error(`${name}-${k}: HTTP ${r.status}`); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }));
  const unit = gl.getParameter(gl.ACTIVE_TEXTURE); gl.activeTexture(gl.TEXTURE0 + UNITS[0]); const T = pics.map((p, i) => { const t = texture(gl, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, i % 3 || i > 5 ? gl.RGBA8 : gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, p); gl.generateMipmap(gl.TEXTURE_2D); p.close(); return t; });
  const h = texture(gl, gl.CLAMP_TO_EDGE), was = gl.getParameter(gl.UNPACK_ALIGNMENT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 64, 0, gl.RED, gl.UNSIGNED_BYTE, strands()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, was); gl.generateMipmap(gl.TEXTURE_2D); T.splice(3, 0, h); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(unit);
  return { use(u, q) { gl.uniform4fv(u.uFold, bent(q)); [u.uMapSkin, u.uMapNormal, u.uMapLight, u.uMapHair, u.uLimbSkin, u.uLimbNormal, u.uLimbLight, u.uClothNormal, u.uClothLight, u.uClothMove].forEach((at, i) => { gl.activeTexture(gl.TEXTURE0 + UNITS[i]); gl.bindTexture(gl.TEXTURE_2D, T[i]); gl.uniform1i(at, UNITS[i]); }); gl.activeTexture(gl.TEXTURE0); }, dispose() { for (const t of T) gl.deleteTexture(t); } };
}
// How far he is bent, 0 to 1, from the turns of his bones: chest over pelvis forward, turned (+ to his left), to the side (+ to his right); and the thighs up
export function bent(q: number[][]): number[] { const lim = (v: number, a: number) => Math.max(-1, Math.min(1, v / a)), turn = (a: string, b: string) => { const r = qmul(qconj(q[BI[a]]), q[BI[b]]), s = r[3] < 0 ? -2 : 2; return [r[0] * s, r[1] * s, r[2] * s]; }, c = turn('pelvis', 'chest'), h = (turn('pelvis', 'thighR')[2] + turn('pelvis', 'thighL')[2]) / 2; return [Math.max(0, lim(-c[2], 0.55)), lim(c[1], 0.45), lim(c[0], 0.4), Math.max(0, lim(h, 1.0))]; }
const swap = (s: string, a: string, b: string) => { if (s.split(a).length !== 2) throw new Error('sculpt.js: the shader of body.js has changed at ' + a.slice(0, 40)); return s.replace(a, () => b); };
// Height of the folds that the pose makes, in metres. uFold: bent(); lod below 0: as the picture needs it
const PLEATS = `uniform mediump sampler2D uClothMove;uniform vec4 uFold;
vec3 plait(vec2 u,float l){return (l<0.?texture(uClothMove,u).rgb:textureLod(uClothMove,u,l).rgb)*.040-.020;}
float pleat(vec2 u,float l,bool leg){vec3 a=plait(u,l);if(leg)return a.x*uFold.w;vec2 m=u.y<.535?vec2(1.-u.x,u.y):vec2(fract(u.x+.5),u.y);vec3 b=uFold.y<0.||uFold.z<0.?plait(m,l):vec3(0);return a.x*uFold.x+a.y*max(uFold.y,0.)+b.y*max(-uFold.y,0.)+a.z*max(uFold.z,0.)+b.z*max(-uFold.z,0.);}
`;
// The shaders of body.js with skin, eyes and hair of a sculpted rider added. hung: what lies on his back and shades the shirt, its middle, the way along it and out of it. eye: place and size of the right eye; iris: two colours, linear; cave: the middle of the head, for a mouth of Doug's measures
export function sculpted([vs, fs]: [string, string], { eye, size, iris, hung, cave }: { eye: number[]; size: number; iris: [number[], number[]]; cave?: number[]; hung?: { at: number[]; x: number[]; y: number[] } }): [string, string] {
  const v3 = (v: number[]) => `vec3(${v.map(x => x.toFixed(5)).join()})`;
  const V = swap(swap(vs, 'out vec3 vP,', 'layout(location=6)in vec2 aUV;out vec2 vUV;out mat3 vRot;out vec3 vP,'), 'vP=P;vN=N;', 'vUV=aUV;vRot=mat3(vec3(r0.x,r1.x,r2.x),vec3(r0.y,r1.y,r2.y),vec3(r0.z,r1.z,r2.z));vP=P;vN=N;');
  // the folds of the pose move the cloth, and a gust that runs over it turns it to and from the light
  let W = swap(V, 'void main(){vec3 p=aP', `${PLEATS}void main(){vec3 p=aP`);
  W = swap(W, 'float loose=float(aM.y)/255.;', 'if((aM.x==1u||aM.x==2u)&&aUV.x+aUV.y>0.)P+=N*max(-.006,(aM.x==2u?.25:.85)*pleat(aUV,2.5,aM.x==2u));float loose=float(aM.y)/255.;');
  W = swap(W, 'R=.112*smoothstep(0.,.25,t)', 'R=.118*smoothstep(0.,.10,t)');
  W = swap(W, 'P+=d; //', 'P+=d;{vec3 g=vec3(9,13,11)*cos(dot(aP,vec3(9,13,11))-uT)*.6+vec3(-17,21,8)*cos(dot(aP,vec3(-17,21,8))-uT*1.37+1.)*.4,G=vec3(dot(r0.xyz,g),dot(r1.xyz,g),dot(r2.xyz,g));N=normalize(N-(G-N*dot(G,N))*A*(.35*dot(W,N)+.42*clamp(v/5.,0.,1.)));} //');
  W = swap(W, 'void main(){vec3 p=aP', `${SHADOW}void main(){vec3 p=aP`); W = swap(W, 'vP=P;vN=N;', 'vNear=near(P,N);vP=P;vN=N;'); // how much his own body shuts out the sky: it changes slowly, so it is worked out at the corners and not at every point of the picture
  W = swap(W, 'out vec3 vP,', 'out float vNear;out vec3 vC;out vec3 vP,'); // where a point would be on a chest that has not moved
  const legs = ['thighR', 'thighxR', 'thighL', 'thighxL'].map(b => `aJ.x==${BI[b]}u`).join('||'); // the arms hang beside them and are left alone
  W = swap(W, 'gl_Position=seen(uVP,P,uEye,0.);', `{vec4 a=uB[${3 * BI.chest}],b=uB[${3 * BI.chest + 1}],c=uB[${3 * BI.chest + 2}];vec3 d=P-vec3(a.w,b.w,c.w);vC=a.xyz*d.x+b.xyz*d.y+c.xyz*d.z;}gl_Position=seen(uVP,P,uEye,0.);
 if(aM.x==2u){vec3 e=P-uEye;float k=smoothstep(-.075,-.02,aP.y-.905-.022*cos(atan(abs(aP.z),aP.x)*2.));vec4 g=uVP*vec4(P+normalize(e)*.12*k,1.);gl_Position.z=g.z/g.w*gl_Position.w;}
 if(aM.x==15u&&aP.y>.548&&(aJ.x==0u||${legs})){vec3 e=P-uEye;float k=.022*smoothstep(.548,.582,aP.y)+.12*smoothstep(-.095,-.03,aP.y-.905-.022*cos(atan(abs(aP.z),aP.x)*2.));vec4 g=uVP*vec4(P+normalize(e)*k,1.);gl_Position.z=g.z/g.w*gl_Position.w;}`); // the shorts under the shirt stay behind it, and the thigh behind the shorts
  let F = swap(fs, 'in vec3 vP,', 'in float vNear;in vec3 vC;uniform float uSlung;in vec2 vUV;in mat3 vRot;uniform sampler2D uMapSkin,uMapNormal,uMapLight,uMapHair,uLimbSkin,uLimbNormal,uLimbLight,uClothNormal,uClothLight;uniform float uLid;in vec3 vP,');
  F = swap(F, 'void main(){vec3 N=normalize(vN),V', `${PLEATS}void main(){vec3 N=normalize(vN),V`);
  F = swap(F, 'void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);', `
// a highlight: how much of the sun a surface of roughness r throws to the eye
float lobe(float nh,float nl,float nv,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.,k=r*r*.5;return a2/(3.1416*d*d)/(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k));}
vec3 mirror(vec3 r,vec3 SK,vec3 GR){return mix(GR,SK*(1.+.35*ss(.0,.35,r.y)*ss(1.,.3,r.y)),ss(-.12,.22,r.y));} // sky and water in it, brightest over the horizon
void sculpt(){
 vec3 N=normalize(vN),V=normalize(uEye-vP),SC=uSunCol,SK=uSky,GR=uGround;light(vP,SC,SK,GR);if(dot(N,uSun)>-.3)SC*=veil(vP,uSun);float dp=damp(vP),gloss=shine(vP),wt=max(uWet,dp)*step(.5,gloss),ng=dot(N,uSun),sh=0.,nr=vNear;vec3 c,col;/* where a face is turned from the sun no shadow is looked for: it takes a third of his time */if(vM==14||vM>15&&ng>-.35)sh=shade(vP+N*.012,uSun);
 if(vM==13||vM==15){bool lb=vM==15;if(lb&&!gl_FrontFacing)discard;if(!lb&&!gl_FrontFacing&&vR.y<1.60&&dot(N,V)<-.2){o=vec4(tone(vec3(.030,.009,.008)*(uSky+uGround)*.2),1);return;}/* the back of his cheeks, seen through the open mouth */ // skin; the inside of an arm or a leg is never seen, but where a knee is bent it lies just under the surface
  vec3 L,T;/* one triangle has one vM, so reading inside the branches is safe */if(lb){L=texture(uLimbLight,vUV).rgb;col=texture(uLimbSkin,vUV).rgb;T=texture(uLimbNormal,vUV).xyz*2.-1.;if(vR.z<0.)T.z=-T.z;}else{L=texture(uMapLight,vUV).rgb;col=texture(uMapSkin,vUV).rgb;T=texture(uMapNormal,vUV).xyz*2.-1.;}vec3 G=normalize(vRot*T);float px=length(fwidth(vR)),fine=1.-ss(.00012,.0005,px),R=L.g,ao=L.r*max(nr,lb?.25:.62); /* the head in its own shade is in the map already */
  if(fine>0.){vec3 q=vR*2600.;float a=noise(q),b=noise(q+vec3(3.1,0,0)),d=noise(q+vec3(0,3.7,0));G=normalize(G+vRot*vec3(a-.5,b-.5,d-.5)*.16*fine);} // finer than the map
  col*=(1.-.25*wt)*(lb?vec3(.985,1.32,1.62):vec3(.985,1.11,1.09))/* the maps, that of the body most, are redder than skin is: with this red stands to green as 2.1 and to blue as 3.2, a tanned man between the light and the dark skin of the ColorChecker chart (1.8, 2.4; 2.0, 3.0) */;R=mix(R,min(R,.25),wt);
  // light goes in and comes out a little further on, red the furthest: each colour sees a surface as smooth as its light travels far, and red creeps past the edge of the shade
  float as=ss(.45,.85,dot(G,N)); /* between two fingers the triangles look elsewhere than the surface they stand for: there every colour goes by the surface, or red alone is lit */ vec3 S=normalize(mix(G,N,.55*as)),M=normalize(mix(G,N,.22*as));vec3 nl=vec3(dot(S,uSun),dot(M,uSun),dot(G,uSun)),w=vec3(.30,.11,.06)*(1.+.5*L.b);vec3 dif=clamp((nl+w)/(1.+w),0.,1.);dif=dif*dif*(3.-2.*dif)*.25+dif*.75;
  if(ng>-.22-1.1*L.b)sh=shade(vP+(N+uSun*1.3)*.012,uSun);if(!lb&&L.b>.2)sh=max(sh,shade(vP+uSun*.03,uSun)*ss(.2,.5,L.b)); /* an ear stands off the head, which is a capsule here */ sh*=ss(-.22-1.1*L.b,.10,ng);vec3 so=pow(vec3(sh*mix(1.,ss(.05,.55,L.r),.75)),vec3(.70,1.05,1.15));dif*=so;
  vec3 am=mix(GR,SK,.5+.5*vec3(S.y,M.y,G.y))*pow(vec3(ao),vec3(.72,1.05,1.12));c=col*(SC*dif+am);
  c+=col*vec3(1.,.42,.26)*SC*L.b*(.26*max(0.,-dot(G,uSun))+.08)*(.35+.65*pow(max(0.,dot(-V,uSun)),2.))*mix(.5,1.,sh); // through the ear and the wings of the nose
  vec3 H=normalize(uSun+V);float nv=max(dot(G,V),.03),nh=max(dot(G,H),0.),l=max(dot(G,uSun),0.),f=.028+.972*pow(1.-max(dot(V,H),0.),5.);c+=gloss*SC*sh*l*f*min(7.,mix(lobe(nh,l,nv,R),lobe(nh,l,nv,max(.16,R*.55)),.22+.5*wt));
  float fe=.028+(max(1.-R,.028)-.028)*pow(1.-nv,5.);c+=mirror(reflect(-V,G),SK,GR)*fe*min(1.,ao*ao+.1*ao)*gloss*.85;
 }else if(vM==14){ // the eye: a white ball under a clear dome, the coloured disc lies some way behind it
  vec3 E=vec3(${v3(eye)}.xy,${eye[2].toFixed(5)}*sign(vR.z)),e=normalize(vR-E),g=normalize(uGaze),W=normalize(V*vRot);float r=${size.toFixed(5)},d=acos(clamp(dot(e,g),-1.,1.)),lim=.505,dome=ss(lim+.03,lim-.10,d);
  vec3 q=refract(-W,normalize(mix(e,normalize(e+g*.0),.0)),.75);float pl=.862,k=(dot(e,g)-pl)/max(.15,-dot(q,g));vec3 hit=e+q*max(k,0.)-g*pl;hit-=g*dot(hit,g);float rho=length(hit)/.484,an=atan(hit.y,hit.z);
  float fib=noise(vec3(an*11.,rho*3.,1.))*.6+noise(vec3(an*29.,rho*5.,4.))*.4,pup=.34;vec3 ir=mix(${v3(iris[0])},${v3(iris[1])},ss(.35,.95,rho)*.75);ir*=.55+.95*fib;ir=mix(ir,${v3(iris[0])}*vec3(1.5,1.15,.75),ss(.62,.40,rho)*.45);ir*=1.-.80*ss(.80,1.02,rho);ir*=1.+.9*max(0.,dot(normalize(hit+1e-5),-normalize(uSun*vRot)))*rho*rho*step(.0,dot(g,uSun*vRot));ir=mix(ir,vec3(.004),ss(pup+.05,pup-.03,rho));
  float cor=ss(.45,1.15,abs(e.z-g.z*.0)),vn=abs(noise(e*vec3(9.,26.,12.)+3.)-.5);vec3 wh=mix(vec3(.30,.285,.265),vec3(.31,.185,.155),cor*.8);wh=mix(wh,vec3(.50,.16,.12),ss(.05,.0,vn)*(.12+.45*cor));
  col=mix(wh,ir,ss(lim+.035,lim-.035,d));
  float hi=.0064-.0118*uLid*.62,up=(vR-E).y,occ=mix(.22,1.,ss(hi+.0005,hi-.0050,up))*mix(.55,1.,ss(-.0062,-.0030,up))*mix(.45,1.,ss(.0128,.0085,abs((vR-E).z))); // the lids and lashes shade it
  float nl=dot(N,uSun);vec3 dif=clamp((nl+vec3(.45,.35,.30))/1.4,0.,1.)*mix(.35,1.,sh);c=col*(SC*dif*occ+mix(GR,SK,.5+.5*N.y)*occ*min(1.,nr+.2));
  vec3 G=normalize(N+vRot*(e-g*dot(e,g))*-.35*dome),H=normalize(uSun+V);float nv=max(dot(G,V),.03),l=max(dot(G,uSun),0.),nh=max(dot(G,H),0.);c+=SC*mix(.25,1.,sh)*ss(.3,.75,occ)*min(6.,l*.028*lobe(nh,l,nv,.13));float fe=.026+.974*pow(1.-nv,5.);c+=mirror(reflect(-V,G),SK*1.25,GR*.7)*fe*occ*1.15;
 }else{ // hair on cards
  float a=texture(uMapHair,vUV).r;vec2 z=vUV*vec2(256.,64.);float lod=max(0.,.5*log2(max(dot(dFdx(z),dFdx(z)),dot(dFdy(z),dFdy(z)))));a*=1.+lod*.45;a=clamp((a-.42)/max(fwidth(a),.08)+.5,0.,1.);if(a<.5)discard;
  float id=mix(noise(vec3(floor(vUV.x*64.),vR.y*300.,vR.z*300.)),.5,min(1.,lod*.7)),tip=mix(vUV.y,.5,min(1.,lod*.5));col=vM==17?vec3(.055,.040,.032):mix(vec3(.080,.077,.074),vec3(.41,.405,.395),id*.75+.25*tip)*mix(.62,1.08,ss(-.050,.004,vR.x))*(.72+.56*noise(vR*46.))*mix(.68+.64*noise(vec3(vR.x*110.,vR.y*50.,vR.z*110.)),1.,min(1.,lod*.6));if(vM==16&&vR.x>.075)col=mix(vec3(.13,.105,.085),vec3(.42,.38,.33),id);
  vec3 px=dFdx(vP),py=dFdy(vP);vec2 u=vec2(dFdx(vUV.y),dFdy(vUV.y)),s=vec2(dFdx(vUV.x),dFdy(vUV.x));vec3 T=normalize((py*s.x-px*s.y)*sign(u.y*s.x-u.x*s.y)+N*1e-5);if(dot(N,V)<0.&&vM==16)N=normalize(N-V*dot(N,V)*1.1);T=normalize(T-N*dot(T,N));
  vec3 H=normalize(uSun+V);float th=dot(normalize(T+N*(.10+.12*(id-.5))),H),t2=dot(normalize(T-N*.16),H),tl=dot(T,uSun),ao=mix(.68,1.,ss(0.,.6,tip))*vAO*nr;float fl=mix(clamp(dot(N,uSun)*.75+.25,0.,1.),sqrt(max(0.,1.-tl*tl)),.35)*sh*ss(-.35,.25,dot(N,uSun));
  c=col*(SC*fl*mix(.82,1.,tip)+mix(GR,SK,.5+.5*N.y)*ao)+gloss*SC*sh*ss(-.1,.3,dot(N,uSun))*ao*(.045*pow(max(0.,1.-th*th),45.)+col*.20*pow(max(0.,1.-t2*t2),11.));
 }
 o=vec4(tone(far(shore(c,vP,vR,SK*1.1+SC*(.26+.62*max(dot(N,uSun),0.))),vP,uEye)),1);}
void main(){if(vM>=13&&vM<=17){sculpt();return;}vec3 N=normalize(vN),V=normalize(uEye-vP);`);
  // folds of the cloth: the way it faces, and the shade in them
  F = swap(F, 'Surf s=Surf(vec3(.5),.6,.04,0.,0.,0.,1.,vec3(0,-1,0));', `float fold=1.;if(vM==1||vM==2){vec3 T=texture(uClothNormal,vUV).xyz*2.-1.;float f=texture(uClothLight,vUV).r;vec2 ux=dFdx(vUV),uy=dFdy(vUV);if(vUV.x+vUV.y>0.){
  bool leg=vM==2;float pull=leg?uFold.w:max(uFold.x,abs(uFold.y));vec3 R=normalize(vRN);N=normalize(vRot*mix(normalize(T),R,.35*pull)+vN-normalize(vRot*R)); // drawn tight, the folds of rest go; vN has the gust in it
  float k=max(1.,.004/max(max(length(ux),length(uy)),1e-6)),h=pleat(vUV,-1.,leg),hx=dFdx(h),hy=dFdy(h);if(k>1.5){hx=(pleat(vUV+ux*k,-1.,leg)-h)/k;hy=(pleat(vUV+uy*k,-1.,leg)-h)/k;}vec3 a=cross(py,N),b=cross(N,px);float det=dot(px,a);N=normalize(abs(det)*N-sign(det)*(hx*a+hy*b)+1e-12)*(gl_FrontFacing?1.:-1.);fold=f*(1.-.75*ss(.001,-.007,h));}}Surf s=Surf(vec3(.5),.6,.04,0.,0.,0.,1.,vec3(0,-1,0));`);
  // under a raised arm the cloth is drawn out: there the print is laid on where the cloth is, not where it was
  if (F.includes('vec2 u=printAt(p)/.46;')) F = swap(swap(F, 'vec2 u=printAt(p)/.46;', 'vec2 u=printAt(p)/.46;bool coll=vUV.x+vUV.y==0.;if(coll)u=u*mat2(.94,.34,-.34,.94)+vec2(.37,.21);'), 'bool board=n.x<-.5&&p.x<-.20;', 'bool board=p.x<-.185;'); // the collar is cut from another part of the cloth
  if (F.includes('vec2 printAt(')) F = swap(F, 'vec3 t=mix(textureLod(uPrint,u,max(log2(max(px*1600.,1.)),4.*pit)).rgb,mix(textureLod(uPrint,u,7.).rgb,uCloth,.35),.75*pit);', 'float lv=log2(max(px*1600.,1.));vec3 t=textureLod(uPrint,u,lv).rgb;if(pit>0.)t=mix(t,textureLod(uPrint,printAt(vec3(vC.xy,sign(p.z)*min(abs(vC.z),.2)))/.46,lv).rgb,ss(.0,.35,pit));');
  F = swap(swap(F, 'float sh=shade(vP+N*.012,uSun),nl=dot(G,uSun),ng=dot(N,uSun);', 'float nl=dot(G,uSun),ng=dot(N,uSun),sh=ng>-.12-.55*max(0.,s.soft-1.)?shade(vP+N*.012,uSun):0.;'), '*near(vP,N);bool lining', '*vNear;bool lining');
  // koa wood with its flames in place of plain yellow; the lines of the frets
  F = swap(F, 'float ao=(vM==', `if(vM==5){float g=noise(vR*vec3(30.,55.,55.)),h2=sin(dot(vR,vec3(260.,150.,-190.))+9.*g);s.col*=mix(vec3(.40,.25,.15),vec3(.66,.47,.32),.5+.5*h2*g*(1.-ss(.002,.006,length(fwidth(vR)))));s.rough=.22;}float ao=(vM==`);
  F = swap(F, 'float ao=(vM==', `${hung ? `if(vM==1&&uSlung<.5&&vR.x<-.05){vec3 d=vR-${v3(hung.at)},u1=${v3(hung.x)};float l=dot(d,u1),w=dot(d,cross(u1,${v3(hung.y)})),q=l<.10?length(vec2((l+.005)/.118,w/.085))-1.:max(abs(w)/.085-.24,(l-.37)*9.);s.ao*=mix(.38,1.,ss(-.15,.42,q));s.col*=mix(.55,1.,ss(-.1,.30,q));}` : ''}float ao=(vM==`);
  // The mouth is a cave: its light is gone a centimetre behind the lips, and the teeth darken to the sides. Lit like his cheek it showed sky and sun on wet flesh
  if (cave) F = swap(F, 'float ao=(vM==', `if(vM==9||vM==11){vec3 q=(vR-${v3(cave)})*1000.;float z=abs(q.z),k=vM==11?ss(13.,1.5,85.-.0165*z*z-q.x):ss(19.,9.,z);if(vM==11){s.col=mix(vec3(.030,.009,.008),vec3(.27,.092,.078),k);s.rough=.7;}else s.col*=mix(.10,.9,k)*mix(.45,1.,ss(-45.,-51.,q.y));s.ao*=mix(.2,1.,k);sh*=.75*k;gloss*=.5*k;}float ao=(vM==`);
  F = swap(F, 'float ao=(vM==', 's.col*=mix(.45,1.,fold);float ao=mix(.35,1.,fold)*(vM==');
  return [W, F];
}
