// The small splashes of src/bursts.js on the white water of src/whiteskin.js: fans and torn sheets that leave the lumps along the crest. Drawing only, and only with the graphics switch "skin".
// Each stands on a point of the skin's tables and moves with the wave; which one, where and how old follows from the wave's clock alone, so the same moment is always the same picture.
import * as S from './shaders.js'; import { shadedVS, shadedFS, SKY_BASE } from './clouds.glsl.js'; import { HAZE } from './haze.js'; import { DOME, LAY, TWO, K, ROWS } from './whiteskin.js'; import { BOX, burstSteps, FLOW, FOOT, FROM, G, SHAPES, SIZE, SPREAD, STAGES, TO } from './bursts.js';
import type { Prog } from './draw.js';
import type { Eye, WaveEngine } from './engine.js';
import type { WhiteSkin } from './whiteskin.js';
export const SLOTS = 176, APART = 0.3; // places for a splash on each wave, and how many metres apart along the reef (more on a larger wave): those nearest to the eye. About half of them hold one at any time
export const LANDS = 224; // so many more where a lip is thrown: that wave has two rows, along the crest and where the lip lands
export const f = (x: number) => Number.isInteger(x) ? x + '.0' : String(x), STEP = f((TO - FROM) / (STAGES - 1)), BORN = 0.12; // card time at which one comes out of the water
// Where a place p of the picture at card time t was at time s, by free fall; and the corner of the card, cut to where the water of both pictures is now. k: which shape, t: card time
export const WAS = `vec2 was(vec3 w,vec2 p,float t,float s){float v=(p.y-${f(FOOT)}+${f(G / 2)}*t*t)/t,a=p.x-.5-w.z*v*t,k=w.x*s/t+(1.-w.x)*(1.+w.y*s)/(1.+w.y*t);return vec2(.5+a*k+w.z*v*s,${f(FOOT)}+v*s-${f(G / 2)}*s*s);} // burstAt() of src/bursts.js`, LAID = `vec2 e;float j=clamp((t-${f(FROM)})/${STEP},0.,${f(STAGES - 1)}),l=min(floor(j),${f(STAGES - 2)});
 {vec2 lo=vec2(1),hi=vec2(0);for(int q=0;q<2;q++){vec4 B=uBox[k*${STAGES}+int(l)+q];float s0=${f(FROM)}+(l+float(q))*${STEP};for(int c=0;c<4;c++){vec2 z=was(uFlow[k],vec2((c&1)>0?B.z:B.x,c>1?B.w:B.y),s0,t);lo=min(lo,z);hi=max(hi,z);}}e=mix(clamp(lo,0.,1.),clamp(hi,0.,1.),aQ*.5+.5);} // cut to where the water of both pictures is now
 vU=vec4(was(uFlow[k],e,t,${f(FROM)}+l*${STEP}),was(uFlow[k],e,t,${f(FROM)}+(l+1.)*${STEP}));
 {vec2 o=was(uFlow[k],vec2(0),t,.45);vD=vec4(was(uFlow[k],e,t,.45),was(uFlow[k],vec2(1,0),t,.45).x-o.x,.45/t);} // where this water is at one fixed time: the fine drops are numbered there
`;
export const CARD_VS = shadedVS(`#version 300 es
precision highp float;precision highp int;in vec2 aQ;uniform highp sampler2D uB0,uB1,uB2;uniform mat4 uVP;uniform float uLine,uClock,uSeed;uniform vec3 uEye,uRate[3],uFlow[${SHAPES.length}];uniform vec4 uBox[${SHAPES.length * STAGES}];uniform vec4 uFly,uKeep;uniform vec4 uAlong; // metres along the reef in the middle of the table, and between its closest rows (SEG in src/whiteskin.js); metres between places, half their number
${TWO}out vec3 vPos;out vec4 vU,vD;flat out vec4 vL;out vec3 vS;
${DOME}vec4 rnd(uvec3 q){uint h=q.x*1597334677u^q.y*3812015801u^q.z*2798796415u;h=(h^(h>>15))*2246822519u;h^=h>>13;uint k=h*3266489917u;k^=k>>16;return vec4(h&65535u,h>>16,k&65535u,k>>16)/65535.;}
vec4 at(highp sampler2D s,ivec2 q,vec2 w){return mix(mix(texelFetch(s,q,0),texelFetch(s,q+ivec2(1,0),0),w.x),mix(texelFetch(s,q+ivec2(0,1),0),texelFetch(s,q+ivec2(1),0),w.x),w.y);}
${WAS}
void main(){gl_Position=vec4(2.,2.,2.,1.);vPos=vec3(0);vU=vec4(0);vL=vec4(0);vD=vec4(0);vS=vec3(0);
 int cell=int(floor(uAlong.x/uAlong.z))+gl_InstanceID-int(uAlong.w);uint i=uint(cell+65536),s=uint(uSeed)+17u,g=i/4u;vec4 a=rnd(uvec3(i,s,11u));bool lands=float(g%5u)<uFly.y;float size=(lands?mix(1.6,4.4,a.x*a.x):uFly.y>0.?mix(.9,3.,a.x*a.x):mix(.7,2.,a.x*a.x))*uFly.x,unit=sqrt(size*${f(G / 9.81)}),turn=(${f(TO - BORN)}+.5)*unit,q=uClock/turn+a.y,n=floor(q),age=(q-n)*turn,t=${f(BORN)}+age/unit;if(t>${f(TO)})return;
 uvec2 c=uvec2(uint(int(n)+4096),s);vec4 b=rnd(uvec3(i,c)),d=rnd(uvec3(i+977u,c)),m=rnd(uvec3(g+4001u,uint(int(floor((uClock-age)*.7))+4096),s)); // four stand near each other for a while: loose throws with gaps between them
 vec2 w=vec2(lands?mix(16.2,25.,b.y*b.y):mix(4.3,7.2,b.y),0.); // the columns of THROWN and SPILT in src/whiteskin.js: the crest, or on from the foot of the lip
 float z=((float(g)-16384.+.5)*4.+2.6*(m.x-.5)+2.2*(b.z+d.x-1.))*uAlong.z-uAlong.x,r=abs(z)/uAlong.y;r=r<40.?r:r<88.?20.+.5*r:42.+.25*r;w.y=clamp(${f((ROWS - 1) / 2)}+sign(z)*r,0.,${f(ROWS - 1.01)});ivec2 p=ivec2(w);w=fract(w);p.y+=int(uLine);vec4 b0=at(uB0,p,w),b1=at(uB1,p,w),b2=at(uB2,p,w);
 vec3 Q=vec3(b0.x-uSkin.z,b0.yz);float h=textureLod(uChurn,Q*PER.x+uLay[0]+uRate[0]*age,2.).r-.5+.60*(textureLod(uChurn,(Q*PER.y+uLay[1]+uRate[1]*age).zxy,3.).r-.5);if(b1.w<=0.)return;float least=lands?mix(-.30,.30,ss(.8,2.2,b1.w-age)):uFly.y>0.?-.26:-.13,has=uFly.y>0.?.25:.45,grown=ss(least,least+.05,h)*(lands?ss(0.,.10,b1.w):ss(has,has+.10,b0.w))*(uKeep.w>0.?ss(0.,.5,distance(b0.xyz,uKeep.xyz)-max(3.,1.5+size)):1.);if(grown<=0.)return; // from the lumps, as they were when it left. What stops one on the way lets it sink back, for a splash that is gone from one picture to the next is seen
 h=min(h,textureLod(uChurn,Q*PER.x+uLay[0],2.).r-.5+.60*(textureLod(uChurn,(Q*PER.y+uLay[1]).zxy,3.).r-.5)); // but it stands on the skin as it is now, or it would hang in the air where a lump has sunk
 float full=b0.w*1.25+.75*h-.40,crest=exp(-pow(b2.z/.22,2.))*ss(.3,.9,b2.y);vec3 N=normalize(b1.xyz),D=normalize(mix(N,vec3(.50,.86,0.),.75*b2.x)+vec3(.20,.25,0.)*crest),P=b0.xyz+D*(uSkin.x*mix(1.,1.35,crest)*max(.06,.42+2.1*h)+heap(Q,b1.w).x)*ss(-.05,.85,full)-vec3(0,.05*size,0),E=uEye-P;float dist=length(E); // on the skin as WHITE_VS lays it
 vec3 Y=normalize(vec3(.34,1.,0.)+.55*(d.xyz-.5)*vec3(1.,0.,1.)),X=normalize(cross(Y,E));Y=normalize(Y+.25*cross(E/dist,X)); // up, a little with the wave, and a little towards the eye
 int k=int(b.w*${f(SHAPES.length - 0.01)});${LAID} vPos=P+(X*(e.x-.5)*mix(.8,1.2,d.w)*(a.z<.5?-1.:1.)+Y*(e.y-${f(FOOT)}))*size*grown;vL=vec4(float(k)*${f(STAGES)}+l,j-l,size*grown/dist*uFly.w*${f(4 * SPREAD / SIZE)},mix(.94,1.04,a.w));
 vS=dome(N);gl_Position=uVP*vec4(vPos,1);}
`, 'vPos.xz');
// Two pictures, each where free fall has it now. A hard edge from the stored distance; white by the amount of water, thin it lets the sky behind it through.
export const CARD_FS = shadedFS(`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;in vec3 vPos;in vec4 vU,vD;flat in vec4 vL;in vec3 vS;out vec4 o;uniform sampler2DArray uBurst;uniform vec3 uEye,uSun,uSunCol,uZen,uHor;uniform float uExp;
${S.TONE}${SKY_BASE}${HAZE}
// Fine drops round it, too small for the pictures: single specks, never a haze. How many, by how much water is near; each has one place in the flying water for the whole flight, so they fly as it does.
// Round, at least two pixels wide and with a soft edge, or they would blink on their way from pixel to pixel.
float specks(){vec2 u=vU.xy,q=min(u,1.-u);if(min(q.x,q.y)<.01)return 0.;float px=vL.z*${f(SIZE / (4 * SPREAD))},n=exp2(clamp(floor(log2(px/2.5)),3.,10.)),v=smoothstep(24.,96.,px)*smoothstep(1.9,1.4,vD.w);vec2 g=vD.xy*n;uvec3 k=uvec3(ivec3(floor(g),vL.x/${f(STAGES)})+4096);uint h=k.x*1597334677u^k.y*3812015801u^k.z*2798796415u;h=(h^(h>>15))*2246822519u;h^=h>>13;if(float(h&65535u)>v*.55*65535.)return 0.;
 vec2 c=(fract(g)-.5-.16*(vec2(h>>16&255u,h>>24)/127.5-1.))/vD.zw;float dot_=clamp((.32/max(vD.z,vD.w)-length(c))*px/n+.5,0.,1.);if(dot_<=0.)return 0.; // most of a card is neither: it need not read
 v*=smoothstep(.03,.42,mix(textureLod(uBurst,vec3(u,vL.x),3.6).r,textureLod(uBurst,vec3(vU.zw,vL.x+1.),3.6).r,vL.y));return float(h&65535u)>v*.55*65535.?0.:dot_;}
void main(){vec4 a=texture(uBurst,vec3(vU.xy,vL.x)),b=texture(uBurst,vec3(vU.zw,vL.x+1.));vec2 p=min(vU.xy,1.-vU.xy),q=min(vU.zw,1.-vU.zw);if(min(p.x,p.y)<0.)a.r=0.;if(min(q.x,q.y)<0.)b.r=0.;vec4 m=mix(a,b,vL.y);
 float cut=(m.r-.5)*max(vL.z,1.)+.5;if(cut<CUT){cut=specks();if(cut<max(CUT,.02))discard;m.g=.7;}
 vec3 V=uEye-vPos;float d=length(V),w=smoothstep(.30,1.,m.g)*mix(.55,1.,smoothstep(0.,2.2,cut/max(vL.z,1.)*8.));vec3 c=mix(vec3(.46,.58,.68),vec3(.93,.955,.975),w)*(mix(vS,onFoam(vS),.7)*(.80+.25*w)+uSunCol*max(.52+1.1*(m.a-.5)-.7*(m.b-.5),.04))*vL.w;c=haze(c,V/d,d,vPos.y);o=vec4(tone(c),clamp(cut,0.,1.));}`);
export class BurstCards {
  e: WaveEngine; P: Prog; tex: WebGLTexture | null = null; steps: Generator<unknown, WebGLTexture> | null;
  constructor(e: WaveEngine) { this.e = e; this.P = e.program(CARD_VS, CARD_FS.replaceAll('CUT', e.samples > 1 ? '.02' : '.5'), ['aQ']); this.steps = burstSteps(e); }
  // Some ms of the work on their pictures; until they are there, none are drawn. all: to the end, for a picture that must not depend on the time it took
  make(ms = 5, all = false) { const end = performance.now() + ms; while (this.steps && (all || performance.now() < end)) { const r = this.steps.next(); if (r.done) { this.tex = r.value; this.steps = null; } } }
  ready() { this.make(); return !!this.tex; }
  // With the solid things, after the skin they stand on
  draw(skin: WhiteSkin, t: number, cam: Eye, vp: Float32Array) {
    this.make(); if (!this.tex || !skin.list.length) return 0; const { e, P } = this, gl = e.gl, u = P.u, soft = e.samples > 1; gl.useProgram(P.p); e.bind(P, [['uB0', skin.base.t[0]], ['uB1', skin.base.t[1]], ['uB2', skin.base.t[2]], ['uBurst', this.tex, 1], ['uEnv', e.env.t]]); gl.activeTexture(gl.TEXTURE0 + 17); gl.bindTexture(gl.TEXTURE_3D, skin.churn); gl.uniform1i(u.uChurn, 17);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); e.sky(u, t); e.skyMap.cast(u); gl.uniform1f(u.uExp, e.exposure); gl.uniform4fv(u.uBox, BOX); gl.uniform3fv(u.uFlow, SHAPES.flatMap(k => [FLOW[k].radial, FLOW[k].wide, FLOW[k].lean])); gl.uniform3fv(u.uRate, LAY.slice(0, 3).flatMap(([size, ...v]) => v.map(x => x / size)));
    gl.uniform4f(u.uFly, (e.field.L / 10) ** 0.5, skin.spills ? 0 : 2, 0, Math.abs(vp[5] || 1) * gl.drawingBufferHeight / 2); gl.bindVertexArray(e.quad); if (soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    { const c = e.clear; gl.uniform4f(u.uKeep, c ? c[0] : 0, c ? c[1] : 0, c ? c[2] : 0, c ? 1 : 0); } /* none on him */ const many = SLOTS + (skin.spills ? 0 : LANDS); gl.uniform4f(u.uAlong, skin.grid[0], skin.step, APART * skin.step / 0.42, many / 2); gl.uniform1f(u.uHeap, skin.heap); skin.list.forEach((wv, i) => { gl.uniform1f(u.uLine, i * ROWS); gl.uniform1f(u.uSeed, (wv.i % 4096 + 4096) % 4096); gl.uniform1f(u.uClock, t - wv.T); gl.uniform4f(u.uSkin, skin.out, skin.step, e.field.crestAt(wv, 0, t), 0); gl.uniform3fv(u.uLay, skin.lay(wv, t)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many); });
    if (soft) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); return skin.list.length * many * 2;
  }
}
