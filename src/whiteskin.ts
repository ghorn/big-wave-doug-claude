// White water with a body of its own: a second, finer mesh over the broken part of a wave, pushed out by a picture of churned water and lit by a short shader. docs/WHITEWATER.md, design 1.
// Drawing only: contact() and water() do not know it. All of it follows from the break clock, so the same moment is always the same picture. Off unless engine.whiteOn (the graphics switch "skin").
// Two steps. BASE works out the water's own surface, the dear part, at a few thousand points, into a table. The mesh reads it: its corners are many but cheap.
// The churn is a block, not a picture: the surface moves through it. So it has no seam and is stretched nowhere, whichever way a face looks, and it boils by itself as the water falls.
import * as S from './shaders.js'; import { shadedVS, shadedFS, SKY_BASE } from './clouds.glsl.js'; import { HAZE } from './haze.js'; import { BREAKS } from './breaks.js';
import type { Prog, Target } from './draw.js';
import type { Eye, WaveEngine } from './engine.js';
import type { Joint, Wave } from './field.js';
// Where along the wave the rows of the table lie, in steps of the finest: close together in the middle, twice and four times as far apart outside.
const SEG = [[40, 1], [24, 2], [12, 4]] as const, HALF = SEG.reduce((n, [k]) => n + k, 0), MOST = 2; export const ROWS = 2 * HALF + 1; // MOST: waves that get a skin
// Columns of the table: from behind the crest over the lip to its tip, then on from the foot. What lies between, the tube, has no outside. The second number: in how many steps the mesh goes on to the next one, by the real distances, so that corners stand about 15 cm apart wherever lumps can.
const THROWN: [number, number][] = [[20, 4], [26, 4], [32, 4], [36, 4], [39, 4], [42, 3], [44, 3], [48, 3], [52, 3], [56, 3], [60, 3], [64, 3], [68, 3], [72, 3], [76, 2], [78, 1], ...Array.from({ length: 14 }, (_, i): [number, number] => [142 + i, 3]), [156, 6], [158, 6], [160, 7], [162, 7], [164, 7], [166, 7], [168, 8], [171, 8], [174, 0]];
// A wave that spills throws nothing: there what lies between is its front, and it is white from the crest long before a lip would have landed.
const SPILT: [number, number][] = [[20, 4], [26, 4], [32, 4], [36, 4], [39, 4], [42, 3], [44, 3], [49, 3], [54, 3], [59, 3], [64, 3], [69, 3], [74, 3], [79, 3], [84, 3], [89, 3], [94, 3], [99, 3], [104, 3], [109, 3], [114, 3], [119, 3], [124, 3], [129, 3], [134, 3], [138, 3], [142, 3], [145, 3], [148, 3], [151, 3], [154, 3], [157, 4], [160, 4], [162, 4], [164, 4], [166, 4], [168, 5], [171, 5], [174, 0]];
// The breaks where it stands: those where it looked better than the round heads and the smooth old water. Where a lip is thrown it is not there yet: at Sunset it changes next to nothing, at Pipeline the hump behind is too smooth, on the giants it is domes like spotted snow. engine.whiteAll shows it everywhere, to look at.
export const PLACES: ReadonlySet<string> = new Set(['steamer', 'rincon']);
// How many times as large all lumps and grain are as on a wave a man can stand beside. The largest eddies in broken water are about as large as the wave is high; with lumps of one size a wave of 20 m looked like crusted snow on one of two. What is large moves faster, by the root of its size. 1 up to 14 m (Teahupo'o has 12.5), the full size from 20 on: Waimea 2.6, Mavericks 3, Jaws 3.1, Nazare 3.7.
export const wideOf = (L: number) => { const k = Math.min(Math.max((L - 14) / 6, 0), 1); return 1 + (L / 8 - 1) * k * k * (3 - 2 * k); };
export const K = THROWN.length;
// By the setting of the mesh. fine: rows of it for each row of the table, and so many thirds of the steps between columns; drops: thousands for a wave; waves: how many get a skin. Coarser corners read a softer churn, and the rest of it stays in the light.
const GRADE: Record<string, { fine: number; drops: number; waves: number }> = { low: { fine: 1, drops: 5, waves: 1 }, medium: { fine: 2, drops: 15, waves: 2 }, high: { fine: 3, drops: 30, waves: 2 } };
const PART = 8, PARTS = (ROWS - 1) / PART; // the mesh is drawn in parts of so many rows, and only those that are broken and in view
const SIDE = 96, TILE = 5; // the block of churn: texels, metres
// How large the block is laid three times, and how each moves in the frame of the wave, m/s: the heaps slide down the front, the lumps on them fall faster and stay behind, the grain is stirred by both.
export const LAY: [number, number, number, number][] = [[TILE, 0.7, -1.5, 0.25], [TILE / 2.6, -0.9, -2.3, -0.4], [TILE / 7.7, 0.4, -3.1, 0.5], [2.8 * TILE, 0.5, -0.9, 0.2]];
// One slice of the block, which joins at all its sides: r = height, gba = its slopes. By formula: heaps that have been pulled about, with creases between them.
const SLICE_FS = `#version 300 es
precision highp float;precision highp int;in vec2 vP;out vec4 o;uniform float uZ,uPuff;
vec3 dir(ivec3 i,int n){uvec3 q=uvec3((i+n*4)%n)+uvec3(uint(n)*7u);uint h=q.x*1597334677u^q.y*3812015801u^q.z*2798796415u;h=(h^(h>>15))*2246822519u;h^=h>>13;h*=3266489917u;h^=h>>16;float z=float(h&65535u)/32767.5-1.,a=float(h>>16)*9.58738e-5,r=sqrt(max(1.-z*z,0.));return vec3(r*cos(a),r*sin(a),z);}
float gn(vec3 u,int n){vec3 p=u*float(n),q=floor(p),f=p-q,w=f*f*f*(f*(f*6.-15.)+10.);ivec3 i=ivec3(q);vec4 a,b;for(int k=0;k<4;k++){ivec3 d=ivec3(k&1,k>>1,0);a[k]=dot(dir(i+d,n),f-vec3(d));d.z=1;b[k]=dot(dir(i+d,n),f-vec3(d));}a=mix(a,b,w.z);a.xy=mix(a.xz,a.yw,w.x);return 1.6*mix(a.x,a.y,w.y);}
float churn(vec3 u){vec3 w=u+.045*vec3(gn(u+.13,6),gn(u.yzx+.57,6),gn(u.zxy+.31,6));
 float s=.50*gn(w,5)+.34*(1.7*abs(gn(w+.17,9))-.5);w=mix(w,u,.4);return .5+.62*(s+.20*(1.7*abs(gn(w+.41,17))-.5)+.13*gn(w+.73,29)+.08*gn(u+.29,43));}
// On a wave of house height: heads, round on top, with sharp creases between them, and smaller ones on those. puff: 1 in the middle of a cell, less with the square of the distance from it
float puff(vec3 u,int n){vec3 p=u*float(n),q=floor(p),f=p-q;ivec3 i=ivec3(q);float d=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){vec3 g=vec3(a,b,c),v=g+.5+.42*dir(i+ivec3(a,b,c),n)-f;d=min(d,dot(v,v));}return 1.-d;}
float heads(vec3 u){vec3 w=u+.030*vec3(gn(u+.13,6),gn(u.yzx+.57,6),gn(u.zxy+.31,6));return .5+1.5*(.62*(puff(w,4)-.70)+.34*(puff(w+.17,9)-.70)+.20*(puff(u+.41,21)-.70)+.10*gn(u+.73,40));}
float form(vec3 u){return uPuff>.5?heads(u):churn(u);}
void main(){vec3 u=vec3(vP*.5+.5,uZ);vec2 e=vec2(.6/${SIDE}.,0.);float h=form(u);o=vec4(h,(vec3(form(u+e.xyy),form(u+e.yxy),form(u+e.yyx))-h)/(e.x*${TILE}.)*.16+.5);}`;
const f = (x: number) => Number.isInteger(x) ? x + '.0' : String(x);
// The rows of this strip in place of the water's
const ownRows = (s: string) => s.replace(/const float GRID_A=[^;]*;/, 'const float GRID_A=1.,GRID_B=0.,GRID_C=0.;').replace(/float rowAt\(float k\)\{[^\n]*\n/, `float rowAt(float k){float i=(k+1.)/uGrid.z-${HALF}.,n=abs(i);return uGrid.x+uGrid.y*uGrid.z*sign(i)*(${SEG.map(([k, d], q) => `${f(d)}*clamp(n-${f(SEG.slice(0, q).reduce((a, [m]) => a + m, 0))},0.,${f(k)})`).join('+')});}\n`);
const ROW_WHITE = ownRows(S.ROW_FS), LINES = MOST * ROWS;
// The water's own corner shader, run for each point of the table. 0: place, how much white water there is. 1: normal, clock since the landing. 2: slow parts of the light. The arc is filled in by the next step. Where a lip lands the first second belongs to the round heads, and it comes as they go: before that it stood as a beige slab beside the falling sheet.
export const BASE_FS = ownRows(S.WATER_ROWS).replace(/invariant gl_Position;[^\n]*/, '').replace('in vec2 aG;', 'vec2 aG;vec4 glP;uniform vec4 uTab;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;uniform float uCol[' + K + '];').replace(/\bout (vec[234]|float) (v[A-Z][A-Za-z]*);/g, '$1 $2;').replace(/gl_Position/g, 'glP').replace('void main(){', () => 'void main(){aG=vec2(uCol[int(gl_FragCoord.x)],(gl_FragCoord.y-.5-uTab.x)*uGrid.z-1.);')
  .replace('glP=uVP*vec4(pos,1);', () => `
 float topY=j.meta.y*L*j.amp;vec2 jn=(p.p-vec2(j.crest+L*j.meta.z,L*j.amp*j.meta.w))/L;float joint=exp(-dot(jn,jn)/.010);
 bool spills=uB2.z>0.;if(spills)joint=0.;float m=body*(spills?1.:ss(uTab.y,uTab.z,post))*(1.-ss(.86,1.,abs(k)));if(c<0.||!spills&&post<=0.)m=0.;
 o0=vec4(pos,m);o1=vec4(N,spills?1.:post);o2=vec4(joint,p.p.y/max(topY,.3),dx/L,j.life);return;`);
// h: height and slopes of the churn at a place, in the frame of the wave. The second and third lie turned about, so that the copies do not line up.
export const TWO = `uniform mediump sampler3D uChurn;uniform vec4 uSkin;uniform vec3 uLay[4];uniform float uHeap,uWide;const vec3 PER=vec3(${LAY.slice(0, 3).map(l => f(1 / l[0])).join()});
float ss(float a,float b,float x){return smoothstep(a,b,x);}
// What a lip that lands throws up: a heap in lumps of several metres, highest soon after the landing, then it sinks into the roller. Its tops are rounded off, or they stood there as rocks. x: its height in metres, yzw: its slope.
vec4 heap(vec3 Q,float post){float k=uHeap*ss(.0,.5,post)*mix(1.,.25,ss(1.,3.4,post));vec4 c=k>0.?textureLod(uChurn,Q*${f(1 / LAY[3][0])}+uLay[3],2.6)-.5:vec4(0);float x=max(.35+2.1*c.r,0.),r=exp(-1.4*x);return vec4(k*.85*(1.-r),k*uWide*2.5*r*${f(1.2 / 0.16 / LAY[3][0])}*c.gba);}
`;
// The sky as it is, clouds and sunset with it, from the side the water looks to: read once a corner, never for a pixel.
export const DOME = `uniform highp sampler2D uEnv;vec3 dome(vec3 n){vec3 s=normalize(n+vec3(0,.9,0));return textureLod(uEnv,vec2(atan(s.z,s.x)*.15915494+.5,asin(clamp(s.y,-1.,1.))*.31830989+.5),6.5).rgb;}
`;
export const WHITE_VS = shadedVS(`#version 300 es
precision highp float;precision highp int;in vec2 aG;uniform highp sampler2D uB0,uB1,uB2;uniform mat4 uVP;uniform float uLine;uniform vec4 uKeep;uniform vec3 uLane,uEye;
${TWO}out vec3 vPos;out vec3 vN;out highp vec3 vQ;out vec4 vX;out vec4 vA;out vec3 vS;out vec3 vH;
${DOME}vec4 at(highp sampler2D s,ivec2 q,vec2 w){return mix(mix(texelFetch(s,q,0),texelFetch(s,q+ivec2(1,0),0),w.x),mix(texelFetch(s,q+ivec2(0,1),0),texelFetch(s,q+ivec2(1),0),w.x),w.y);}
void main(){vec2 g=min(floor(aG),vec2(${K - 2},${ROWS - 2})),w=aG-g;ivec2 q=ivec2(g)+ivec2(0,int(uLine));vec4 b0=at(uB0,q,w),b1=at(uB1,q,w);float m=b0.w,post=b1.w;if(post<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 b2=at(uB2,q,w); // what is not drawn leaves before the dear part
vec3 N=normalize(b1.xyz);
 vQ=vec3(b0.x-uSkin.z,b0.y,b0.z)*uWide;float lod=log2(max(uSkin.y*uWide*${f(SIDE / TILE)}*uSkin.w,1.))+.6;
 vA=textureLod(uChurn,vQ*PER.x+uLay[0],lod)-.5;float h=vA.r+.60*(textureLod(uChurn,(vQ*PER.y+uLay[1]).zxy,lod+1.).r-.5);
 if(uWide<.5)m*=ss(5.,9.,aG.x)*ss(.25,.75,m)*ss(6.,20.,distance(b0.xyz,uEye)); // on a giant only where the white is closed, not on every streak of the face; and close to the lens, where its lumps are coarser than what one sees, it lies down on the water
 float e=m*1.25+(.75+.55*ss(0.,.2,m)*(1.-ss(.4,.8,m)))*h-.40,crest=exp(-pow(b2.z/.22,2.))*ss(.3,.9,b2.y);
 vec4 H=heap(vQ,post);vH=H.yzw;float up=(uSkin.x*mix(1.,uWide<.5?mix(.4,.8,ss(2.,5.,post)):1.35,crest)*max(.06,.42+2.1*h)+H.x*(uWide<.5?1.-.75*crest:1.))*(uWide<.5?ss(.25,1.,e):ss(-.05,.85,e))*(1.-uKeep.w*(1.-ss(1.3,3.,distance(b0.xyz,uKeep.xyz+uLane*clamp(dot(b0.xyz-uKeep.xyz,uLane)/max(dot(uLane,uLane),1e-4),0.,1.)))))-.30*clamp(.04-e,0.,.6)-.2*(1.-ss(0.,.14,m));
 if(uWide<.5&&up>0.){float top=mix(.9,2.6,ss(.6,3.,post));up=top*(1.-exp(-up/top));} // lump on heap stood there five metres high, with a corner, a second after the landing: they rise over the first seconds, and never so high
 vec3 D=normalize(mix(N,vec3(.50,.86,0.),.75*b2.x)+vec3(.20,.25,0.)*crest);
 vPos=b0.xyz+D*up;vN=normalize(mix(N,vec3(.45,.89,0.),.5*b2.x));vX=vec4(b2.x,b2.y,uHeap>0.?H.x/uHeap-.30:0.,e);vS=dome(vN);
 gl_Position=e<-.45?vec4(2.,2.,2.,1.):uVP*vec4(vPos,1);
 // in the lane it lies as low as the old water: there it counts as a little nearer, or that shows through in smooth patches
 float lane=dot(uLane,uLane);if(lane>0.&&gl_Position.w>1.){vec3 a=b0.xyz-uKeep.xyz;float pull=.4*ss(1.,2.,length(a))*(1.-ss(3.,4.,distance(a,uLane*clamp(dot(a,uLane)/lane,0.,1.))))*ss(-.05,.3,e);vec4 q=uVP*vec4(vPos+pull*normalize(uKeep.xyz+uLane-vPos),1);gl_Position.z=q.z/q.w*gl_Position.w;}}
`, 'vPos.xz');
export const WHITE_FS = shadedFS(`#version 300 es
precision highp float;in vec3 vPos,vN;in highp vec3 vQ;in vec4 vX;in vec4 vA;in vec3 vS;in vec3 vH;out vec4 o;
uniform vec3 uEye,uSun,uSunCol,uZen,uHor,uScat;uniform float uExp;
${TWO}${S.TONE}${SKY_BASE}${HAZE}
void main(){
 vec3 p=vQ*vec3(1.,.75,1.),V=uEye-vPos;float big=ss(.48,.60,uSkin.x),gi=1.-ss(.4,.67,uWide),weak=1.-ss(.85,1.15,dot(uSunCol,vec3(.3,.5,.2))),dist=length(V),f=mix(mix(1.,.45,gi),mix(.5,mix(.22,0.6,weak),big),ss(10.-3.*big,26.,dist));V/=dist; // drawn out a little the way it falls | f: how much of strands and bubbles one sees. From some way off they melt into one bright white, and what shows is the light on the lumps | big: sooner and brighter on a high wave; the same at Rincon was white without any shape
 vec4 a=vA,b=texture(uChurn,(vQ*PER.y+uLay[1]).zxy)-.5;vec3 G=a.gba+1.2*b.bar;
 vec4 d=texture(uChurn,(p*PER.z+uLay[2]+.06*G).yzx)-.5,e=texture(uChurn,(mix(4.,11.,gi)*p*PER.z+4.*uLay[2]+.10*d.gba).xzy)-.5;float h=a.r+.60*b.r,r=f*(d.r+.8*e.r)+.40*b.r;/*edge*/G=(mix(.9*a.gba+.7*b.bar,G,f)+f*(1.3*d.abg+1.7*e.gab))/.16;
 vec3 N=normalize(vN);G=uSkin.x*uWide*mix(1.3,1.2,gi)*G+vH*mix(1.,.8,gi);G-=N*dot(G,N);vec3 n=normalize(N-G);
 float hs=h*mix(1.,.7,gi),w=r+.5*hs+.5*(vX.w-.45)+mix(.12,.26,big)*(1.-f),air=ss(-.46,.02,w),deep=.5*(1.-ss(-.55,-.26,w)); // how much air is in it: white, then wet and grey, and only in the deepest holes the green of the water itself
 float open=clamp(mix(.66,.74,gi)+mix(1.2,.5,gi)*vX.z+.95*hs+f*(.8*d.r+.7*e.r),mix(.08,.22,gi),1.),S=open*mix(1.,.8,vX.x)*mix(.75,1.,ss(-.1,.6,vX.y));S=max(S*(.6+.4*air),.12);
 float warm=uSunCol.b/max(uSunCol.r,1e-3);vec3 sky=mix(vS,mix(uHor,uZen,.35),mix(.6*ss(.5,.8,warm),.85*ss(.38,.55,warm),big*(1.-weak)));sky=mix(sky,onFoam(sky),.7)*mix(.82,1.06,f); // by day the blue of the clear sky, or broken water in its own shade went the brown of the clouds; under a low sun the sky as it is
 const vec3 Y=vec3(.3,.5,.2);float ls=dot(sky,Y),lu=dot(uSunCol,Y),even=big*weak*ss(.5,.75,warm); // even: a weak sun by day, behind thin cloud, as at Sunset: the light comes from everywhere, no lump throws a shade, and what gives the pile its form is how much of the sky each place sees
 float low=gi*(1.-ss(.55,.85,warm)),nl=1.-ss(16.,48.,dist);sky=mix(sky,mix(uSunCol/max(lu,1e-3),vec3(.88,1.01,1.14),nl)*ls,mix(.5*ss(18.,55.,dist),.85,nl)*low); // under a low sun the water round it goes gold; foam in the lilac of the clouds lay on it like something else. But near the lens the water's own foam stays a cold white, and gold on that was pink marble
 S*=mix(.62+.38*n.y,0.6+0.4*n.y,even);S*=mix(1.,mix(.55,1.08,ss(-.32,.18,h)),gi);S=clamp(S,mix(.10,mix(.85,.34,ss(.2,.9,vX.w)),gi),1.);float in_=S/(1.-mix(.72,0.4,even)*(1.-S));
 vec3 sc=mix(uSunCol,vec3(lu),.55*big*(1.-weak)*ss(.38,.55,warm)); // a high wave in a strong yellowish sun by day, as at Pipeline: the round heads beside it are pure white, and with the sun as it is the skin was beige plaster. Under a low sun it takes the colour of the sun
 sc=mix(sc,lu*vec3(.90,1.01,1.10),.85*nl*low);
 float l=dot(n,uSun),sun=mix(ss(-.48,.90,l),ss(-.45,1.,l)*(.45+.55*max(l,0.)),.6+.4*f)*mix(.55,1.,open)*ss(-.45,.25,dot(N,uSun)+.5*h)*mix(1.,mix(.62,1.,ss(-.30,.10,h)),gi);
 float thin=(1.-air)*pow(max(dot(-V,uSun)*.5+.5,0.),3.); // light from behind comes through where it is thin
 vec3 wet=mix(mix(vec3(.52,.62,.68),uScat*1.2+vec3(.12,.16,.17),deep),vec3(.90,.915,.92),air);
 vec3 c=wet*mix(mix(vec3(.70,.86,1.),vec3(.62,.83,1.02),even),vec3(1.),in_)*mix(1.,1.04,even)*(sky*in_+sc*(mix(mix(1.15,1.38,big),1.12,f)*sun+.10*in_))+uSunCol*uScat*thin*.8;c*=mix(1.,min(1.,1.3/(ls+1.38*lu)),even);
 float gl=pow(max(dot(n,normalize(uSun+V)),0.),70.);c+=uSunCol*gl*mix(.7,.2,air)*sun*f;
 c=haze(c,V,dist,vPos.y);o=vec4(tone(c),1.);}`);
// Where there is no white yet, all of it would be thrown away, after all its reads and without hiding any water: at Pipeline that made the whole picture dearer than without the skin.
export const EDGE_VS = WHITE_VS.replace('if(post<=0.)', 'if(post<=0.||m<.01)');
// Where it thins out it ends as its own grain has it, in shreds, not where a triangle ends: that was the edge of torn paper. What is thrown away costs an Apple chip the sorting out of hidden things, so only the strips where it can thin out are drawn with this one. Just before it ends it is thin and wet, so the water shows through it and the end is no hard step. Only on a high wave: on the face of a small crumbling one it opened blue holes in the middle of the white. Its last centimetres cover a pixel only in part, by the samples of the antialiasing: nothing is blended.
export const EDGE_FS = WHITE_FS.replace('/*edge*/', 'float t=vX.w-.22-mix(1.1,.8,gi)*d.r-.9*b.r-mix(.3,.9,gi)*e.r;if(t<0.)discard;r-=mix(.7*big*(1.-ss(0.,.3,t)),min(r+.1,0.),gi);').replace('o=vec4(tone(c),1.);', 'o=vec4(tone(c),min(t/min(.05+.012*dist,mix(.35,.55,gi)),1.));');
// Water torn off the lumps: one small triangle each, of which the samples of the antialiasing keep a round drop with a soft rim (without them the triangle stays, and is smaller), in throws of twenty that leave the same place together and spread. They fly as thrown water flies, and where they are follows from the clock alone.
const THROW = 20;
export const DROP_VS = shadedVS(`#version 300 es
precision highp float;precision highp int;uniform highp sampler2D uB0,uB1,uB2;uniform mat4 uVP;uniform float uLine,uClock;uniform uint uPer;uniform vec3 uEye;uniform vec4 uFly;
${TWO}uniform float uRound;out vec3 vPos;out vec2 vL,vR;out vec3 vS;
${DOME}vec4 rnd(uvec3 q){uint h=q.x*1597334677u^q.y*3812015801u^q.z*2798796415u;h=(h^(h>>15))*2246822519u;h^=h>>13;uint k=h*3266489917u;k^=k>>16;return vec4(h&65535u,h>>16,k&65535u,k>>16)/65535.;}
vec4 at(highp sampler2D s,ivec2 q,vec2 w){return mix(mix(texelFetch(s,q,0),texelFetch(s,q+ivec2(1,0),0),w.x),mix(texelFetch(s,q+ivec2(0,1),0),texelFetch(s,q+ivec2(1),0),w.x),w.y);}
void main(){uint i=uint(gl_VertexID/3),g=i/${THROW}u;int c=gl_VertexID%3;vec4 a=rnd(uvec3(g,7u,1u));float life=mix(.35,.95,a.x)*uFly.x,q=uClock/life+a.y,n=floor(q),age=(q-n)*life;
 vec4 b=rnd(uvec3(g,uint(int(n)+4096),2u)),d=rnd(uvec3(i,uint(int(n)+4096),3u)),d2=rnd(uvec3(i,uint(int(n)+4096),5u));
 vec2 w=vec2(b.x<.60?mix(4.,uFly.z,b.y):mix(uFly.z,${K - 2}.,b.y*b.y),(float(g/uPer)+b.z)*${PART}.+d.x-.5);w=clamp(w+vec2(.5*(d2.x-.5),0.),vec2(0),vec2(${K - 2},${ROWS - 2}));ivec2 t=ivec2(w);w=fract(w);t.y+=int(uLine);
 vec4 b0=at(uB0,t,w);if(b0.w<.35){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 b1=at(uB1,t,w);if(b1.w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 Q=vec3(b0.x-uSkin.z,b0.yz)*uWide;float h=textureLod(uChurn,Q*PER.x+uLay[0],1.).r-.5+.60*(textureLod(uChurn,(Q*PER.y+uLay[1]).zxy,2.).r-.5);
 if(h<-.12+.10*b.w){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 b2=at(uB2,t,w); // most drops end before here
 vec3 D=normalize(mix(normalize(b1.xyz),vec3(.45,.89,0.),.45+.5*b2.x)+.75*(b.wyx-.5)+.42*(d.yzw-.5)),v=(D*(.2+(1.1+3.*b.w*b.w)*(.25+.95*d2.y))+vec3(.4,.8,0.))*uFly.y;
 vec3 P=b0.xyz+D*(uSkin.x*max(.06,.42+2.1*h)+heap(Q,b1.w).x)+v*age-vec3(0,4.905*age*age,0);vec3 V=v-vec3(0,9.81*age,0),E=uEye-P;float dist=length(E);
 float z2=d2.z*d2.z,size=mix(.003,.020,z2*z2)*(1.-.4*age/life),least=dist*uFly.w,seen=min(size/least,1.);bool gone=seen<.3*fract(d.z*57.);size=max(size,least*mix(.75,1.15,d.x)); // what is smaller than a pixel is drawn as one, but only as strong as it would show: many of those together are mist. Nothing larger: a piece of a hand's width drawn as one triangle was confetti
 vec3 Y=normalize(cross(E,V)+1e-5),X=normalize(V)*min(size*2.2,size+length(V)*.004);
 vR=uRound*(c==0?vec2(-1.,-1.733):c==1?vec2(-1.,1.733):vec2(2.,0.));vPos=P+X*vR.x+Y*size*vR.y;vL=vec2(.72+.28*d2.w,seen);vS=dome(D);
 gl_Position=gone||dist<1.2?vec4(2.,2.,2.,1.):uVP*vec4(vPos,1);}
`, 'vPos.xz');
export const DROP_FS = shadedFS(`#version 300 es
precision highp float;in vec3 vPos;in vec2 vL,vR;in vec3 vS;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uZen,uHor,uScat;uniform float uExp;
${S.TONE}${SKY_BASE}${HAZE}
void main(){vec3 V=uEye-vPos;float d=length(V);vec3 c=vec3(.93,.95,.96)*(mix(vS,onFoam(vS),.7)*1.05+uSunCol*.62)*vL.x;c=haze(c,V/d,d,vPos.y);o=vec4(tone(c),(.2+.8*vL.y)*(1.-smoothstep(.45,1.,length(vR))));}`);
// How much of a giant's skin is there, by the distance of the lens from its white in wave heights. Beside the rider, with the lip over him, it hid behind the heads and nobody could tell it, but it cost a tenth of the picture; and a wave that broke long before, eight heights away, is a white line. So it grows out of the water between NEAR and lies down again at FAR, and what is not there is not worked out at all.
const NEAR = [1.1, 1.6], FAR = [4.5, 6.5];
export const showOf = (gap: number) => { const s = ([a, b]: number[]) => { const x = Math.min(Math.max((gap - a) / (b - a), 0), 1); return x * x * (3 - 2 * x); }; return s(NEAR) * (1 - s(FAR)); };
// What a break's white water needs before it is on show, as a job; null when it is there or the place has none (src/boot.js, readyWater())
export const whiteBlock = (e: { whiteOn?: boolean; whiteAll?: boolean; white?: WhiteSkin }, key: string) => { const puff = wideOf(BREAKS[key].scale) > 2; return e.whiteOn && (e.whiteAll || PLACES.has(key)) && !e.white?.churns[+puff] ? () => { (e.white ||= new WhiteSkin(e as WaveEngine)).churn(puff); } : null; };
export class WhiteSkin {
  e: WaveEngine; P: Prog; E: Prog; R: Prog; B: Prog; D: Prog; rows: Target; base: { t: WebGLTexture[]; f: WebGLFramebuffer }; churns: Record<string, WebGLTexture> = {}; meshes: Record<string, { vao: WebGLVertexArrayObject; row: number; body: number; all: number }> = {}; spills = false; parts: [number, number, number, boolean][] = []; list: Wave[] = []; shows: Record<number, number> = {}; // shows: how much of it is there, for each wave of a giant
  grid: [number, number, number, number] = [0, 0, 0, 0]; out = 0; step = 0; wide = 1; comes: [number, number] = [0.7, 2]; // comes: from when to when after the landing it comes, s
  get grade() { return GRADE[this.e.q.name] || GRADE.high; }
  constructor(e: WaveEngine) {
    this.e = e; const gl = e.gl; this.P = e.program(WHITE_VS, WHITE_FS, ['aG']); this.E = e.program(EDGE_VS, EDGE_FS, ['aG']); this.D = e.program(DROP_VS, DROP_FS, []); this.R = e.program(S.SKY_VS, ROW_WHITE, ['aP']); this.B = e.program(S.SKY_VS, BASE_FS, ['aP']);
    const table = (w: number, h: number, n: number, form: number) => { const fb = gl.createFramebuffer(), t = Array.from({ length: n }, (_, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, form, w, h); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); return t; }); gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f: fb, w, h }; };
    { const q = table(ROWS, MOST * S.ROW_TEXELS, 1, gl.RGBA32F); this.rows = { ...q, t: q.t[0] }; } this.base = table(K, LINES, 3, gl.RGBA32F);
  }
  // The mesh of one grade: its corners in places of the table, its triangles row by row. row: indices for each row of the table.
  mesh(fine: number, spills: boolean) {
    return this.meshes[`${fine}${spills}`] ||= (() => {
      const at = (spills ? SPILT : THROWN).flatMap(([, n], k) => { const m = Math.max(1, Math.round(n * fine / 3)); return n ? Array.from({ length: m }, (_, i) => k + i / m) : [k]; }), nc = at.length, nr = (ROWS - 1) * fine + 1, v = new Float32Array(nr * nc * 2), x = new Uint32Array((nr - 1) * (nc - 1) * 6);
      for (let i = 0, q = 0; i < nr; i++) for (let k = 0; k < nc; k++) { v[q++] = at[k]; v[q++] = i / fine; }
      let q = 0; const own = spills ? SPILT : THROWN, inner = (k: number) => { const c = own[Math.floor(at[k])][0]; return spills ? c >= 49 && c < 114 : c >= 48 && c < 72 || c >= 146 && c < 158; }, body = at.slice(0, -1).filter((_, k) => inner(k)).length; for (const mid of [true, false]) for (let i = 0; i < nr - 1; i++) for (let k = 0; k < nc - 1; k++) if (inner(k) === mid) { const a = i * nc + k, b = a + nc; for (const n of (i + k) & 1 ? [a, b, a + 1, a + 1, b, b + 1] : [a, b, b + 1, a, b + 1, a + 1]) x[q++] = n; }
      return { vao: this.e.vao([[0, v, 2]], x), row: (nc - 1) * 6 * fine, body: body * 6 * fine, all: body * 6 * (nr - 1) }; // corners in a row of the table, those of its inner columns, and where the others begin
    })();
  }
  // How far along the reef a row of the table lies, as rowAt() in the shader
  along(i: number) { const n = Math.abs(i - HALF); let s = 0, at = 0; for (const [k, d] of SEG) { s += d * Math.min(Math.max(n - at, 0), k); at += k; } return this.grid[0] + this.step * s * Math.sign(i - HALF); }
  // The clock at which a wave gets its first white: at the landing, or, if it spills, as in WATER_ROWS (run)
  from = (w: Wave) => this.spills ? Math.min(-1.6, w.td - this.e.field.def.spill!) : w.td;
  // Parts of the wave that are broken and in view, neighbours joined: [wave, first part, last part + 1]
  seen(t: number, vp: Float32Array) {
    const F = this.e.field, L = F.L, from = this.from, o = {} as Joint, out: [number, number, number, boolean][] = [], tall = 0.9 * L + 2; // with the drops above it
    this.list.forEach((w, n) => {
      const ends = Array.from({ length: PARTS + 1 }, (_, k) => { const z = this.along(k * PART), x = F.crestAt(w, z, t, o); return { z, x, white: o.te > from(w) + (this.spills ? -0.1 : this.comes[0] - 0.1), full: o.te > from(w) + (this.spills ? 1.6 : 2.3) && o.te < from(w) + 5 && Math.abs(k * PART - HALF) < 0.84 * HALF }; });
      for (let k = 0; k < PARTS; k++) {
        const a = ends[k], b = ends[k + 1]; if (![k - 1, k, k + 1, k + 2].some(q => ends[q]?.white)) continue; /* one more on each side: the ragged edge of the white runs ahead of the clock */ const past = [0, 0, 0, 0, 0]; let q = 0;
        for (const e of [a, b]) for (const dx of [-1.9 * L - 2, 3.2 * L + 2]) for (const y of [-1, tall]) { const x = e.x + dx, z = e.z + (e === a ? -2 : 2), c = (r: number) => vp[r] * x + vp[4 + r] * y + vp[8 + r] * z + vp[12 + r], W = c(3), X = c(0), Y = c(1); past[0] += +(X < -W); past[1] += +(X > W); past[2] += +(Y < -W); past[3] += +(Y > W); past[4] += +(W < 0); q++; }
        if (past.includes(q)) continue; const last = out[out.length - 1]; const full = a.full && b.full; if (last && last[0] === n && last[2] === k && last[3] === full) last[2]++; else out.push([n, k, k + 1, full]);
      }
    }); return out;
  }
  // The block of churn, made when a break first needs it: puff: heads, for a wave of house height
  churn(puff: boolean) {
    const had = this.churns[+puff]; if (had) return had;
    const e = this.e, gl = e.gl, C = e.program(S.SKY_VS, SLICE_FS, ['aP']), fb = gl.createFramebuffer(), T = gl.TEXTURE_3D, tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, tex); gl.texStorage3D(T, 7, gl.RGBA8, SIDE, SIDE, SIDE); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(T, p, gl.REPEAT);
    { const u = C.u; gl.useProgram(C.p); gl.uniform1f(u.uPuff, puff ? 1 : 0); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SIDE, SIDE); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(e.tri); for (let k = 0; k < SIDE; k++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, k); gl.uniform1f(u.uZ, (k + 0.5) / SIDE); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(T, tex); gl.generateMipmap(T); gl.deleteFramebuffer(fb); gl.deleteProgram(C.p); }
    return this.churns[+puff] = tex;
  }
  // Before the canvas is bound: which waves get one, and their tables. Those that have landed and stand nearest to the eye.
  plan(waves: Wave[], t: number, cam: Eye) {
    const e = this.e, F = e.field, gl = e.gl, L = F.L; this.list = []; if (F.open || e.under) return; this.spills = (F.def.spill || 0) > 0; this.step = Math.max(0.042 * L, 0.42); this.wide = wideOf(L); this.out = 0.62 * Math.sqrt(L / 10) * (this.wide > 2 ? 1.4 : 1); this.comes = this.wide > 2 ? [0.1, 0.7] : [0.7, 2]; this.churn(this.wide > 2);
    const unit = this.step * 4, z = Math.round(e.focusZ / unit) * unit; this.grid = [z, this.step * HALF, 1 / HALF, F.def.foamLife];
    // Broken somewhere on the stretch the mesh covers, and not long gone. The clock runs differently along the reef, so it is asked at five places.
    const o = {} as Joint, broken = (w: Wave) => [-1, -0.5, 0, 0.5, 1].some(k => { F.crestAt(w, z + k * this.grid[1], t, o); return o.te > this.from(w) && o.tau < 26; });
    this.list = waves.filter(broken).map(w => ({ w, d: Math.abs(F.crestAt(w, z, t) - cam.eye[0]) })).sort((a, b) => a.d - b.d).slice(0, this.grade.waves).map(q => q.w); this.shows = {}; if (this.wide > 2) this.list = this.list.filter(w => (this.shows[w.i] = showOf(this.gap(w, t, cam.eye) / L)) > 0.02); if (!this.list.length) return;
    const start = (P: Prog, f: WebGLFramebuffer, w: number, h: number) => { gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); return P.u; }; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.bindVertexArray(e.tri);
    { const u = start(this.R, this.rows.f, ROWS, this.rows.h); e.bind(this.R, [['uA0', e.tex.a0, 1]]); e.breakUniforms(u, t); this.list.forEach((w, i) => { e.waveUniforms(u, w, t); gl.uniform4f(u.uGrid, ...this.grid); gl.uniform1i(u.uRow, i * S.ROW_TEXELS); gl.scissor(0, i * S.ROW_TEXELS, ROWS, S.ROW_TEXELS); gl.drawArrays(gl.TRIANGLES, 0, 3); }); }
    { const u = start(this.B, this.base.f, K, LINES); e.bind(this.B, [['uA0', e.tex.a0, 1]]); gl.activeTexture(gl.TEXTURE0 + 17); gl.bindTexture(gl.TEXTURE_2D, this.rows.t); gl.uniform1i(u.uRows, 17); gl.uniform1fv(u.uCol, (this.spills ? SPILT : THROWN).map(c => c[0])); gl.uniformMatrix4fv(u.uVP, false, e.vp); gl.uniform3fv(u.uEye, cam.eye); e.breakUniforms(u, t); if (u.uFr) gl.uniform4f(u.uFr, 0, 1, 0, 0); if (u.uOuter) gl.uniform2f(u.uOuter, 0, 0); gl.uniform4f(u.uGrid, ...this.grid);
      this.list.forEach((w, i) => { e.waveUniforms(u, w, t); gl.uniform1i(u.uRow, i * S.ROW_TEXELS); gl.uniform4f(u.uTab, i * ROWS, ...this.comes, 1 - (this.shows[w.i] ?? 1)); gl.scissor(0, i * ROWS, K, ROWS); gl.drawArrays(gl.TRIANGLES, 0, 3); }); }
    gl.disable(gl.SCISSOR_TEST);
  }
  // Where the three layers of churn lie on a wave now
  // Along the reef: its middle, and how far from there it begins to thin and has ended; null for a wave that has none.
  reach(w: Wave) { const k = this.shows[w.i] ?? 1; return this.list.some(o => o.i === w.i) ? [this.grid[0], k * (this.along(HALF * 1.86) - this.grid[0]), k * (this.along(2 * HALF) - this.grid[0])] : null; }
  // How far the lens is from the nearest broken place of a wave, seen from above, in metres
  gap(w: Wave, t: number, eye: ArrayLike<number>) { const o = {} as Joint; let d = Infinity; for (let k = 0; k <= PARTS; k++) { const z = this.along(k * PART), x = this.e.field.crestAt(w, z, t, o); d = Math.min(d, Math.hypot(x - eye[0], z - eye[2]) + 2 * this.e.field.L * Math.min(Math.max(this.from(w) - o.te, 0), 1)); } return d; } // what is about to break counts more and more, or the skin would jump as the next piece lands
  // How high a landing lip throws the white water up, in metres; where the wave only crumbles, nothing is thrown.
  get heap() { return this.spills ? 0 : 1.8 * Math.sqrt(this.e.field.L / 10); }
  lay(wv: Wave, t: number) { return LAY.flatMap(([size, ...v]) => v.map((v, k) => { const x = wv.i * [0.317, 0.713, 0.549][k] - v * (t - wv.T) / size / Math.sqrt(this.wide); return x - Math.floor(x); })); }
  // With the solid things, before the water.
  draw(t: number, cam: Eye, vp: Float32Array) {
    if (!this.list.length) return 0; const e = this.e, gl = e.gl, G = this.grade, M = this.mesh(G.fine, this.spills), size = Math.sqrt(e.field.L / 10), throws = Math.round(G.drops * 1000 / THROW / PARTS); this.parts = this.seen(t, vp); if (!this.parts.length) return 0;
    for (const P of [this.P, this.E, this.D]) {
      if (P === this.P && !this.parts.some(q => q[3])) continue;
      const u = P.u, drops = P === this.D; if (e.samples > 1 && P !== this.P) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.useProgram(P.p); e.bind(P, [['uB0', this.base.t[0]], ['uB1', this.base.t[1]], ['uB2', this.base.t[2]], ['uEnv', e.env.t]]); gl.activeTexture(gl.TEXTURE0 + 17); gl.bindTexture(gl.TEXTURE_3D, this.churn(this.wide > 2)); gl.uniform1i(u.uChurn, 17);
      gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); e.sky(u, t); e.skyMap.cast(u); gl.uniform1f(u.uExp, e.exposure); if (u.uScat) gl.uniform3fv(u.uScat, e.field.def.water.scatter); gl.bindVertexArray(drops ? e.tri : M.vao);
      if (u.uKeep) { const c = e.clear; gl.uniform4f(u.uKeep, c ? c[0] : 0, c ? c[1] : 0, c ? c[2] : 0, c ? 0.96 : 0); const l = c && e.fell; gl.uniform3f(u.uLane, l ? cam.eye[0] - c[0] : 0, l ? cam.eye[1] - c[1] : 0, l ? cam.eye[2] - c[2] : 0); } // at most 5 cm above the water under his board, or he would seem to sink in it; once he fell, also between him and the eye, or a lump in front hides his head
      if (drops) gl.uniform1ui(u.uPer, throws); if (drops) gl.uniform1f(u.uRound, e.samples > 1 ? 1 : 0.55); if (drops) gl.uniform4f(u.uFly, Math.sqrt(size), size ** 0.5, (this.spills ? SPILT : THROWN).findIndex(c => c[0] >= 60), 0.55 / (Math.abs(vp[5] || 1) * gl.drawingBufferHeight / 2)); // the last: half a pixel at one metre, or a far drop would flicker
      this.list.forEach((wv, i) => {
        const q = t - wv.T, lay = this.lay(wv, t);
        gl.uniform1f(u.uLine, i * ROWS); gl.uniform4f(u.uSkin, this.out, this.step, e.field.crestAt(wv, 0, t), 1 / G.fine); gl.uniform3fv(u.uLay, lay); gl.uniform1f(u.uHeap, this.heap); gl.uniform1f(u.uWide, 1 / this.wide); if (drops) gl.uniform1f(u.uClock, q);
        for (const [n, a, b, full] of this.parts) if (n !== i) continue; else if (drops) gl.drawArrays(gl.TRIANGLES, a * throws * THROW * 3, (b - a) * throws * THROW * 3); else { if (full === (P === this.P)) gl.drawElements(gl.TRIANGLES, (b - a) * PART * M.body, gl.UNSIGNED_INT, a * PART * M.body * 4); if (P === this.E) gl.drawElements(gl.TRIANGLES, (b - a) * PART * (M.row - M.body), gl.UNSIGNED_INT, (M.all + a * PART * (M.row - M.body)) * 4); }
      });
    }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); return this.parts.reduce((n, [, a, b]) => n + (b - a) * (PART * M.row / 3 + throws * THROW), 0);
  }
}
