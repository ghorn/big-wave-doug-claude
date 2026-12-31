// Draws the land of src/coast.js: hills with their own light and shade, trees and houses near the water, and the same land in the reflection map.
import { HEX_GLSL, MEAN } from './hex.js'; import { PROP_VS } from './ground.js'; import { SKY_VS, SKY_FN, NOISE, TONE, FOAM_FS } from './shaders.js'; import { HAZE } from './haze.js'; import { Coast, coastMeshSteps, sectorSeen, DROP } from './coast.js'; import { finish, inBands } from './steps.js'; import { shadedVS } from './clouds.glsl.js'; import { standingSteps, plantAtlas } from './plants.js';
import type { CoastData, CoastMesh } from './coast.js';
import type { Camera, Gpu, Part, Prog, Target, Uniforms } from './draw.js';
import type { SeaFloor } from './floor.js';
import type { Edge } from './ground.js';
interface Drawn { n: number; vao: WebGLVertexArrayObject; bufs: WebGLBuffer[] }
// H, C: the pictures of heights and colours; sunAt: the sun the shadows were made for; calls, drawn: of the last picture
export interface CoastView {
  e: Gpu; gl: WebGL2RenderingContext; data: Record<string, CoastData>; relief: Prog; land: Prog; plant: Prog; house: Prog; cut?: Prog; mirror: Prog; crowns: WebGLTexture; gully: WebGLTexture; atlas?: WebGLTexture;
  mesh: (Omit<CoastMesh, 'v' | 'index'> & { vao: WebGLVertexArrayObject; bufs: WebGLBuffer[]; tide: number; v: null; index: null }) | null; plants: (Drawn & { leaf: number[] }) | null; houses: Drawn | null; tH: WebGLTexture | null; tC: WebGLTexture | null; slope: Target | null; coast: Coast | null; sunAt: string | null; calls: number; drawn: number;
  prints: Record<string, Prog>; next?: Built | null; env?: Target | null; envFor?: string;
}
// The land of one break, made beforehand or shown. envFor: the light the reflection env was made in
export type Built = { id?: string } & Partial<Pick<CoastView, 'mesh' | 'plants' | 'houses' | 'tH' | 'tC' | 'slope' | 'coast' | 'sunAt' | 'env' | 'envFor'>>;
// Largest error of the mesh, as an angle seen from the break; and trees.
export const COAST_QUALITY: Record<string, { tol: number; plants: number }> = { high: { tol: 0.0008, plants: 1 }, medium: { tol: 0.0018, plants: 0.7 }, low: { tol: 0.0035, plants: 0.3 } };

// Once per break and sun: rg = slope of the ground, b = how much of the sun reaches it past the ridges, a = how much of the sky it sees.
export const RELIEF_FS = `#version 300 es
precision highp float;precision highp int;in vec2 vP;out vec4 o;uniform highp sampler2D uH;uniform vec4 uGrid,uRing;uniform vec3 uSunM;uniform vec2 uTurn; // a0 da s0 ds | d0 k w h | sun in map axes | cos sin
float ring(float j){return uRing.x/uRing.y*(exp(uRing.y*(uGrid.z+uGrid.w*j))-1.);}
float H(vec2 i){return textureLod(uH,(i+.5)/uRing.zw,0.).r;}
float HP(vec2 p){return H(vec2((atan(p.y,p.x)-uGrid.x)/uGrid.y,(log(1.+uRing.y*length(p)/uRing.x)/uRing.y-uGrid.z)/uGrid.w));}
void main(){vec2 i=floor(gl_FragCoord.xy);float a=uGrid.x+uGrid.y*i.x,r=ring(i.y),r0=ring(max(i.y-1.,0.)),r1=ring(min(i.y+1.,uRing.w-1.)),h=H(i);vec2 e=vec2(cos(a),sin(a)),P=e*r;
 vec2 g=e*(H(i+vec2(0,1))-H(i-vec2(0,1)))/(r1-r0)+vec2(-e.y,e.x)*(H(i+vec2(1,0))-H(i-vec2(1,0)))/(2.*uGrid.y*r);
 float cell=.5*(r1-r0),sh=1.,t=cell*1.2,up=uSunM.y/length(uSunM.xz);vec2 s=normalize(uSunM.xz);for(int n=0;n<30;n++){float q=(h+t*up-HP(P+s*t))/(t*.035);sh=min(sh,q);t*=1.22;if(t>1.2e4||sh<0.)break;}
 float ao=0.;for(int d=0;d<8;d++){float b=float(d)*.7854+.3;vec2 v=vec2(cos(b),sin(b));float m=0.,q=cell*1.5;for(int n=0;n<5;n++){m=max(m,(HP(P+v*q)-h)/q);q*=2.1;}ao+=m/sqrt(1.+m*m);}
 g=vec2(uTurn.x*g.x+uTurn.y*g.y,uTurn.x*g.y-uTurn.y*g.x);vec3 N=normalize(vec3(-g.x,1.,-g.y));o=vec4(N.xz*.5+.5,clamp(sh,0.,1.),1.-ao/8.);}`;

// Two tileable pictures of relief finer than the map: tree crowns, and hillsides cut by water. rg = slope, b = height, a = patches.
const RELIEF2 = (f: string) => FOAM_FS.slice(0, FOAM_FS.indexOf('void main()')) + `float R(vec2 u){${f}}
void main(){vec2 u=vP*.5+.5,e=vec2(1./512.,0.);o=vec4((vec2(R(u+e)-R(u-e),R(u+e.yx)-R(u-e.yx))/(2.*e.x))*.02+.5,R(u),fb(u+.4,5.)*1.05);}`;
export const CROWNS_FS = RELIEF2(`float s=.25*fb(u,9.);for(int k=0;k<3;k++){float n=k==0?21.:k==1?34.:71.;vec2 p=(u+.02*vec2(vn(u,17.),vn(u+.5,17.)))*n,i=floor(p),f=fract(p);float b=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),h=h2(i+g,n),q=g+h-f;b=max(b,(.45+.55*h2(i+g+3.,n).y)*max(0.,1.-dot(q,q)*1.15));}s+=b*(k==0?.42:k==1?.34:.16);}return s*.95;`);
export const GULLY_FS = RELIEF2(`vec2 w=u+.05*vec2(fb(u,4.)-.5,fb(u+.37,4.)-.5);float s=0.,a=.5,n=5.;for(int i=0;i<6;i++){float v=abs(2.*fb(w+float(i)*.17,n)-1.)*1.9;s+=a*min(v,1.);n*=2.;a*=.52;}return s;`);
// The sea is drawn flat and the land sunk by the earth's curve. That hides far shores from a low eye, as it should, but from high up it drowned every plain lower than the curve: there the land is lifted back.
const LIFT = `smoothstep(150.,600.,uEye.y)*smoothstep(6.25e6,2.025e7,dot(vPos.xz,vPos.xz))`; // by eye height, and from 2.5 to 4.5 km out: beyond the seafloor map, whose edge must stay joined
export const COAST_VS = shadedVS(`#version 300 es
precision highp float;in vec3 aP;in vec2 aU;uniform mat4 uVP;uniform vec4 uAt;uniform vec2 uSize;uniform vec3 uEye;out vec3 vPos;out vec2 vU; // uAt: risen tide | 0 screen, 1 reflection map, -1 the same upside down
void main(){vPos=aP-vec3(0,uAt.x,0);vPos.y+=${LIFT}*dot(vPos.xz,vPos.xz)*${DROP};vU=(aU*(uSize-1.)+.5)/uSize;if(uAt.y==0.)gl_Position=uVP*vec4(vPos,1);
 else{vec3 d=vPos-vec3(0,3,0);float r=length(d.xz);gl_Position=vec4(atan(d.z,d.x)*.31830989,uAt.y*atan(d.y,r)*.63661977,r/6e4*2.-1.,1);}}`, 'vPos.xz');
const FS = (env: boolean, cut?: boolean) => `#version 300 es
precision highp float;precision highp int;in vec3 vPos;in vec2 vU;in float vLit;out vec4 o;uniform sampler2D uRelief,uColour,uCrowns,uGully,uFoam;uniform vec3 uEye;uniform float uExp,uMax;uniform vec2 uSize;${cut ? 'uniform highp sampler2D uH;uniform vec4 uAt;' : ''}
${NOISE}${SKY_FN}${TONE}${HAZE}${HEX_GLSL}
const vec4 CROWNS=${MEAN.crowns},FOAM=${MEAN.foam};
void main(){float lift=${LIFT};${cut ? 'if(textureLod(uH,vU,0.).r<uAt.z-9.*(1.-lift))discard;' : ''}vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec4 R=texture(uRelief,vU),b1=hex(uCrowns,vPos.xz/170.,CROWNS),b3=hex(uCrowns,vPos.zx/47.+.3,CROWNS);vec3 c=pow(texture(uColour,vU+(b1.xy+b3.xy-1.)*5./uSize).rgb,vec3(2.2))*uMax; // the pattern also bends the colours by a few metres, or 10 m squares would melt into each other
 vec3 n=vec3(R.x*2.-1.,0.,R.y*2.-1.);n.y=sqrt(max(1.-dot(n,n),.02));
 float lum=dot(c,vec3(.3,.6,.1)),plant=smoothstep(.02,.20,(c.g-max(c.r,c.b))/max(c.g,1e-3)),tree=plant*smoothstep(.085,.045,lum),side=smoothstep(.93,.62,n.y),flank=n.z*n.z/(n.x*n.x+n.z*n.z+1e-4);
 c*=mix(1.,.15/max(lum,.15),.75*smoothstep(8.,16.,vPos.y)); // white roofs and bare lots smear over the ground: held down where no beach can be
 c=mix(c,c*vec3(1.17,1.05,.76),plant); c.b=min(c.b,mix(c.b,c.g*.42,plant)); // satellites see leaves through blue air
 vec4 b2=mix(texture(uGully,vec2(vPos.z,vPos.y*.3)/780.+.3),texture(uGully,vec2(vPos.x,vPos.y*.3)/780.),flank); // crowns; and gullies that run down the slope, finer than the mesh
 float rib=side*max(tree,.7);vec2 s=(b1.xy-.5)*mix(.3,1.9,tree)+(b2.x-.5)*4.*rib*vec2(flank,1.-flank);
 float lie=smoothstep(.02,.16,dot(V,n)),scrub=smoothstep(.20,.09,lum)*(1.-tree)*smoothstep(3.,6.,vPos.y);s=mix(s,(b1.xy+b3.xy-1.)*1.5,scrub);s*=lie; // seen edge on, flat ground would turn into stripes
 float hole=mix(1.,(.25+1.25*b1.b)*(.62+.8*b3.b),tree*mix(.5,1.,lie))*mix(1.,.62+.85*b2.b,rib)*mix(1.,(.45+1.*b3.b)*(.7+.6*b1.b),scrub*mix(.5,1.,lie));
 if(side>.12&&tree<.9){vec4 f=mix(texture(uFoam,vec2(vPos.z,vPos.y*1.6)*.021+.3),texture(uFoam,vec2(vPos.x,vPos.y*1.6)*.021),flank);vec4 g=mix(texture(uFoam,vec2(vPos.z,vPos.y*2.)*.0047+.6),texture(uFoam,vec2(vPos.x,vPos.y*2.)*.0047+.2),flank);float k=smoothstep(.12,.6,side)*(1.-plant);hole*=mix(1.,(.25+1.1*f.a+.4*f.r)*(.55+.8*g.a),k);c=mix(c,(min(lum,.16)*.5+.026)*vec3(1.05,.98,.87),.8*k);} // bare steep ground is broken rock
 n=normalize(n-vec3(s.x,0.,s.y)*.6);c*=hole;c=mix(c,c*vec3(1.35,1.12,.8),rib*smoothstep(.35,.75,b2.b+.3*b2.a-.15)); // sunlit ribs carry fern and grass, gullies dark forest
 float sun=max(dot(n,uSun),0.);sun=mix(sun,.25+.75*sun,.35*tree)*R.b*vLit;
 c*=mix(uHor,uZen,.45)*(.52+.48*n.y)*mix(.35,1.,R.a*R.a)+uSunCol*sun;
 float wash=smoothstep(1.3,.2,vPos.y+.7*b1.b-.3)*(1.-plant)*(1.-lift);c=mix(c,(mix(uHor,uZen,.4)+uSunCol*vLit*max(uSun.y,.2))*.55,wash*.7*smoothstep(.35,.7,b1.a+.3*b1.b)); // the wash at the waterline
 o=vec4(${env ? 'haze(c,V,dist,vPos.y)' : 'tone(haze(c,V,dist,vPos.y))'},1);}`;
export const COAST_FS = FS(false), COAST_ENV_FS = FS(true), COAST_CUT_FS = FS(false, true); // cut: far shores by the height map, pixel by pixel, not by the mesh's coarse triangles. A program of its own, because a shader that can discard costs early depth tests

export const PLANT_VS = shadedVS(`#version 300 es
precision highp float;precision highp int;in vec2 aQ;in vec4 aB;in vec4 aK;uniform mat4 uVP;uniform vec3 uEye;out vec3 vPos;out vec2 vU;out vec3 vC;flat out float vSway; // foot x y z, height | tile, width/height, shade, flip
void main(){vec3 b=aB.xyz;vec2 d=normalize(uEye.xz-b.xz);vec3 r=vec3(d.y,0,-d.x);vec3 p=b+r*aQ.x*.5*aB.w*aK.y+vec3(0,(aQ.y*.5+.5)*aB.w,0);vPos=p;float u=aQ.x*aK.w*.5+.5;vU=vec2((aK.x+mix(.01,.99,u))*.1666667,.5-aQ.y*.49);
 vC=vec3(aK.z,aQ.x,aQ.y);vSway=aB.w;gl_Position=uVP*vec4(p,1);}`, 'aB.xz');
export const PLANT_FS = `#version 300 es
precision highp float;in vec3 vPos;in vec2 vU;in vec3 vC;in float vLit;flat in float vSway;out vec4 o;uniform sampler2D uAtlas;uniform vec3 uEye;uniform float uExp;uniform vec3 uLeaf;
${NOISE}${SKY_FN}${TONE}${HAZE}
void main(){vec4 t=texture(uAtlas,vU);float a=clamp((t.a-.42)/max(fwidth(t.a),.02)+.5,0.,1.);if(a<.05)discard;vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec3 r=normalize(vec3(V.z,0.,-V.x)),n=normalize(r*vC.y*.8+vec3(0,.45+.5*vC.z,0)+V*.5);
 vec3 q=t.rgb/max(t.a,.02),c=mix(vec3(.115,.10,.082),uLeaf*vC.x*mix(vec3(1),vec3(.86,.82,1.15),q.b),q.g)*(.25+1.1*q.r);float s=max(dot(n,uSun),0.)*.8+.2*pow(max(dot(-V,uSun),0.),3.);
 c*=mix(uHor,uZen,.45)*(.5+.5*n.y)*(.55+.45*(vC.z*.5+.5))+uSunCol*vLit*s*(.35+.65*(vC.z*.5+.5));o=vec4(tone(haze(c,V,dist,vPos.y)),a);}`;

// Walls with rows of dark windows, roofs with a darker weathered side. A normal of half length marks rock or metal without windows.
export const HOUSE_FS = `#version 300 es
precision highp float;in vec3 vPos;in vec3 vN;in vec3 vC;in float vLit;out vec4 o;uniform sampler2D uFoam;uniform vec3 uEye;uniform float uExp;
${NOISE}${SKY_FN}${TONE}${HAZE}
void main(){vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec3 n=normalize(vN),c=vC*(.72+.5*texture(uFoam,vec2(vPos.x+vPos.z,vPos.y)*.06).a);vec2 q=vec2(dot(vPos.xz,vec2(-n.z,n.x))/2.7,vPos.y/3.),w=fwidth(q);
 float gl=0.;if(abs(n.y)<.2&&dot(vN,vN)>.5){vec2 f=abs(fract(q)-.5);float g=smoothstep(.30+w.x,.30-w.x,f.x)*smoothstep(.24+w.y,.24-w.y,f.y);gl=.8*mix(g,.27,smoothstep(.35,.8,max(w.x,w.y)));c=mix(c,vec3(.025,.03,.035),gl);}
 c*=mix(uHor,uZen,.45)*(.52+.48*n.y)*.85+uSunCol*vLit*(max(dot(n,uSun),0.)+.12*max(uSun.y,0.)*(1.-n.y));c+=gl*.06*mix(uHor,uZen,.3);o=vec4(tone(haze(c,V,dist,vPos.y)),1);}`; // light thrown back by the ground in front, about a quarter of what falls on it; and panes mirror the low sky

export class CoastView {
  constructor(engine: Gpu) { const e = this.e = engine; this.gl = e.gl; this.data = {}; // starts its programs; each is read when it is first used
    this.relief = e.program(SKY_VS, RELIEF_FS, ['aP']); this.land = e.program(COAST_VS, COAST_FS, ['aP', 'aU']); this.plant = e.program(PLANT_VS, PLANT_FS, ['aQ', 'aB', 'aK']); this.house = e.program(PROP_VS, HOUSE_FS, ['aP', 'aN', 'aC']); this.mirror = e.program(COAST_VS, COAST_ENV_FS, ['aP', 'aU']);
    this.prints = { crowns: e.program(SKY_VS, CROWNS_FS, ['aP']), gully: e.program(SKY_VS, GULLY_FS, ['aP']) }; }
  get programs() { return [this.relief, this.land, this.plant, this.house, this.mirror, ...Object.values(this.prints)]; }
  // The pictures of treetops and gullies, drawn once
  *printSteps() { const e = this.e; for (const [k, P] of Object.entries(this.prints) as ['crowns' | 'gully', Prog][]) if (!this[k]) { P.u; const r = e.target(512, 512, false, true); yield* inBands(e, r, () => this[k] || e.pass(P, r)); const t = e.mips(r); if (this[k]) e.gl.deleteTexture(t); else { this[k] = t; e.gl.deleteProgram(P.p); } yield; } }
  add(data: CoastData) { this.data[data.key] = data; }
  free(o: Built) { const gl = this.gl; for (const m of [o.mesh, o.plants, o.houses]) if (m) { gl.deleteVertexArray(m.vao); m.bufs.forEach(b => gl.deleteBuffer(b)); } for (const t of [o.tH, o.tC, o.slope?.t, o.env?.t]) if (t) gl.deleteTexture(t); for (const r of [o.slope, o.env]) if (r) gl.deleteFramebuffer(r.f); }
  clear() { this.free(this); this.mesh = this.plants = this.houses = this.tH = this.tC = this.slope = this.coast = this.env = this.sunAt = null; }
  // Everything that depends on the break, the seafloor map's place or the quality setting. near: landMesh().edge
  set(floor: SeaFloor | null, near: Edge | null | undefined, quality: string) {
    const data = floor && this.data[floor.key], next = this.next; this.next = null; let o: Built | null = null; if (data) o = next?.id === data.key + quality ? next : finish(this.build(data, floor!, near, quality)); if (next && next !== o) this.free(next);
    this.clear(); if (!o) return null; finish(this.printSteps()); Object.assign(this, o); this.coast!.floor = floor!; return this.coast;
  }
  takeEnv() { const r = this.env; this.env = null; if (!r || this.envFor === JSON.stringify(this.e.L)) return r; this.free({ env: r }); } // the reflection made beforehand, if the light is still the same
  keep(o: Built) { if (this.next) this.free(this.next); this.next = o; } // made beforehand (src/ready.js) for the set() to come
  *build(data: CoastData, floor: SeaFloor, near: Edge | null | undefined, quality: string) {
    const { gl, e } = this, q = COAST_QUALITY[quality] || COAST_QUALITY.high, coast = new Coast(data, floor), o: Built = { id: data.key + quality, coast }, { m, st } = (data.made ||= {})[quality] ||= { m: yield* coastMeshSteps(coast, q.tol, near), st: yield* standingSteps(coast, near, q.plants) }; // kept for the next visit
    yield; const v = gl.createVertexArray(), bufs = [gl.createBuffer(), gl.createBuffer()]; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, bufs[0]); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); [[0, 3, 0], [1, 2, 12]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 20, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW); gl.bindVertexArray(null); o.mesh = { ...m, vao: v, bufs, tide: floor.tide, v: null, index: null }; yield;
    const tex = (i: number, f: number, t: number, d: ArrayBufferView<ArrayBuffer>, mips?: boolean) => { const o = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D, o); gl.texImage2D(gl.TEXTURE_2D, 0, i, data.w, data.h, 0, f, t, d); for (const k of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_WRAP_' + k as 'TEXTURE_WRAP_S'], gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mips) gl.generateMipmap(gl.TEXTURE_2D); return o; };
    o.tH = tex(gl.R16F, gl.RED, gl.FLOAT, data.height); yield; o.tC = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, data.colour, true); yield;
    if (st.n) { const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]); o.plants = { n: st.n, vao: e.vao([[0, quad, 2], [1, st.at, 4], [2, st.look, 4]]), bufs: e.made, leaf: st.leaf }; gl.bindVertexArray(o.plants.vao); gl.vertexAttribDivisor(1, 1); gl.vertexAttribDivisor(2, 1); gl.bindVertexArray(null); yield; this.atlas ||= plantAtlas(gl); }
    if (st.house) { yield; const p = st.house, k = [0, 1, 2].map(c => { const o = new Float32Array(p.length / 3); for (let i = 0, q = c * 3; i < o.length; i += 3, q += 9) { o[i] = p[q]; o[i + 1] = p[q + 1]; o[i + 2] = p[q + 2]; } return o; }); o.houses = { n: p.length / 9, vao: e.vao(k.map((d, i) => [i, d, 3] as Part)), bufs: e.made }; } return o;
  }
  // Slopes, cast shadows and sky for the sun as it stands. o: what is shown, or what build() gave.
  *lightSteps(o: Built = this) {
    const { gl, e } = this, d = o.coast!.data, F = o.coast!.floor, s = e.L.sun, k = s.join(); if (k === o.sunAt) return; if (!o.slope) o.slope = e.target(d.w, d.h, false, true); const P = this.relief, u = P.u; yield* inBands(e, o.slope, () => { gl.useProgram(P.p); e.bind(P, [['uH', o.tH!]]);
    gl.uniform4f(u.uGrid, d.a0, d.da, d.s0, o.coast!.ds); gl.uniform4f(u.uRing, d.d0, d.k, d.w, d.h); gl.uniform3f(u.uSunM, F.c * s[0] - F.s * s[2], s[1], F.s * s[0] + F.c * s[2]); gl.uniform2f(u.uTurn, F.c, F.s); e.pass(P, o.slope!); }); gl.bindTexture(gl.TEXTURE_2D, o.slope.t); gl.generateMipmap(gl.TEXTURE_2D); o.sunAt = k;
  }
  use(P: Prog, t: number, eye: number[], o: Built = this) { const { gl, e } = this, d = o.coast!.data, u = P.u; gl.useProgram(P.p); e.bind(P, [['uRelief', o.slope?.t!], ['uH', o.tH!], ['uColour', o.tC!], ['uCrowns', this.crowns], ['uGully', this.gully], ['uFoam', e.tex.foam], ['uEnv', e.env.t], ['uAtlas', this.atlas!]]); e.sky(u, t, true); e.skyMap?.cast(u, P !== this.mirror); gl.uniform1f(u.uExp, e.exposure); gl.uniform1f(u.uMax, d.max); gl.uniform3fv(u.uEye, eye); gl.uniform2f(u.uSize, d.w, d.h); return u; }
  // Gives the near ground (LAND_FS) the same satellite colours, so the two meet.
  paint(u: Uniforms, unit: number) { const { gl } = this, c = this.coast; gl.uniform1f(u.uMax, c ? c.data.max : 0); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, c ? this.tC : this.e.tex.foam); gl.uniform1i(u.uColour, unit); if (!c) return; const d = c.data, F = c.floor; gl.uniform4f(u.uCoast, d.a0, d.da, d.s0, c.ds); gl.uniform4f(u.uCoastR, d.d0, d.k, F.ax - d.at[0], F.az - d.at[1]); gl.uniform2f(u.uTurn, F.c, F.s); }
  // Returns the triangles drawn.
  draw(t: number, cam: Camera, vp: Float32Array) {
    if (!this.coast) return 0; const { gl, e, mesh: m } = this, eye = cam.eye, runs: { start: number; n: number }[] = []; finish(this.lightSteps()); for (const b of m!.blocks) if (sectorSeen(vp, b)) { const r = runs.at(-1); if (r && r.start + r.n === b.start) r.n += b.n; else runs.push({ start: b.start, n: b.n }); } this.calls = runs.length; if (!runs.length) return this.drawn = 0; let n = 0;
    if (this.plants) { const u = this.use(this.plant, t, eye); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uLeaf, this.plants.leaf); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(this.plants.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.plants.n); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); n += 2 * this.plants.n; this.calls++; }
    if (this.houses) { const u = this.use(this.house, t, eye); gl.uniformMatrix4fv(u.uVP, false, vp); gl.bindVertexArray(this.houses.vao); gl.drawArrays(gl.TRIANGLES, 0, this.houses.n); n += this.houses.n / 3; this.calls++; }
    const u = this.use(eye[1] > 150 ? this.cut ||= e.program(COAST_VS, COAST_CUT_FS, ['aP', 'aU']) : this.land, t, eye); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform4f(u.uAt, this.coast.floor.tide - m!.tide, 0, this.coast.floor.tide, 0); gl.bindVertexArray(m!.vao); for (const r of runs) { gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_INT, r.start * 4); n += r.n / 3; } return this.drawn = n;
  }
  // The first use of one of the three programs above, where drivers finish what the link left undone. vp puts every point in one place, so nothing is drawn.
  first(i: number, t: number, cam: Camera, vp: Float32Array, o: Built) {
    const { gl } = this, u = this.use([this.land, this.plant, this.house][i], t, cam.eye, o); gl.uniformMatrix4fv(u.uVP, false, vp); if (!i) { gl.uniform4f(u.uAt, 0, 0, 0, 0); gl.bindVertexArray(o.mesh!.vao); gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_INT, 0); }
    if (i === 1 && o.plants) { gl.uniform3fv(u.uLeaf, o.plants.leaf); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(o.plants.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); } if (i === 2 && o.houses) { gl.bindVertexArray(o.houses.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  }
  // The land in the sky map that the water reflects, as seen from the break. Once per break and sun; target is the map, already holding the sky.
  reflect(target: Target, o: Built = this) {
    if (!o.coast) return; const { gl } = this, m = o.mesh; finish(this.lightSteps(o)); const z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, target.w, target.h);
    const u = this.use(this.mirror, 0, [0, 3, 0], o); gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); gl.viewport(0, 0, target.w, target.h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.bindVertexArray(m!.vao);
    for (const f of [1, -1]) { gl.uniform4f(u.uAt, 0, f, 0, 0); gl.drawElements(gl.TRIANGLES, m!.tris * 3, gl.UNSIGNED_INT, 0); } gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null); gl.deleteRenderbuffer(z); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
