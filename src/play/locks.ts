// What a rider can have without any picture to fetch: hair on cards, and a wetsuit whose folds follow his joints and whose panels are sewn. For everybody with long hair or a suit; sculpt.js is for those with maps.
// Nothing here moves a rider: it only reads the turns of his bones.
import type { Uniforms } from '../draw.js'; import { BI, qmul, qconj } from './body.js'; import { strands, bent, type Maps } from './sculpt.js';
export const LOCK = 18, COMBED = 19, LOOSE = 20, UNIT = 7; // the material of the cards: hanging down, combed to one place, single hairs; the unit of the graphics chip for their hairs
// How far elbows and knees are bent, 0 to 1: right elbow, left elbow, right knee, left knee
export function joints(q: number[][]): number[] { return [['upR', 'foreR'], ['upL', 'foreL'], ['thighR', 'shinR'], ['thighL', 'shinL']].map(([a, b], i) => Math.min(1, 2 * Math.acos(Math.min(1, Math.abs(qmul(qconj(q[BI[a]]), q[BI[b]])[3]))) / (i < 2 ? 1.5 : 1.7))); }
export function lockMaps(gl: WebGL2RenderingContext): Maps {
  const unit = gl.getParameter(gl.ACTIVE_TEXTURE), was = gl.getParameter(gl.UNPACK_ALIGNMENT), t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + UNIT); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 64, 0, gl.RED, gl.UNSIGNED_BYTE, strands()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, was); gl.generateMipmap(gl.TEXTURE_2D); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(unit);
  return { use(u: Uniforms, q) { if (u.uFold) gl.uniform4fv(u.uFold, bent(q)); if (u.uBend) gl.uniform4fv(u.uBend, joints(q)); gl.activeTexture(gl.TEXTURE0 + UNIT); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u.uLocks, UNIT); gl.activeTexture(gl.TEXTURE0); }, dispose() { gl.deleteTexture(t); } };
}
const swap = (s: string, a: string, b: string) => { if (s.split(a).length !== 2) throw new Error('locks.js: the shader of body.js has changed at ' + a.slice(0, 40)); return s.replace(a, () => b); }, v3 = (v: number[]) => `vec3(${v.map(x => x.toFixed(4)).join()})`;
// The shaders of body.js with cards of hair. root, tip: two colours, linear; the hairs lie between them, each with a tone of its own. to: the place that combed hair runs to; up: the way to it from the middle of the head, length 1
export function locked([vs, fs]: [string, string], { root, tip, to, up }: { root: number[]; tip: number[]; to: number[]; up: number[] }): [string, string] {
  const V = swap(swap(vs, 'out vec3 vP,', 'layout(location=6)in vec2 aUV;out vec2 vUV;out vec3 vP,'), 'vP=P;vN=N;', 'vUV=aUV;vP=P;vN=N;');
  let F = swap(fs, 'in vec3 vP,', 'in vec2 vUV;uniform sampler2D uLocks;in vec3 vP,');
  F = swap(F, 'void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);', `
void lock(){
 vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(vUV),uy=dFdy(vUV);float a=texture(uLocks,vUV).r;vec2 zx=ux*vec2(256.,64.),zy=uy*vec2(256.,64.);float lod=max(0.,.5*log2(max(max(dot(zx,zx),dot(zy,zy)),1e-9)));a*=1.+lod*.45;float gap=a;{float cl=128.*exp2(-clamp(floor(lod*1.2+1.),0.,4.));/* far off the hairs end in strands, some pixels wide each: single ends would be a rain of dots */float e=abs(fract(vUV.x*4.)-.5);if(vM!=${LOOSE})a=max(a,(vM==${COMBED}?ss(.0,.16,vUV.y-.05-.16*hash(vec3(floor(vUV.x*cl),2.,5.))):ss(.12,-.06,vUV.y-.66-.30*hash(vec3(floor(vUV.x*cl),4.,1.))))*ss(.50,.36,e+.05*sin(vUV.y*40.+vUV.x*90.)));}/* closed, but for the hairline and the ends */a=clamp((a-.42)/max(fwidth(a),.08)+.5,0.,1.);if(a<.5)discard;gap=mix(ss(.1,.6,gap),.7,min(1.,lod*.6));
 vec3 N=normalize(vN),V=normalize(uEye-vP),SC=uSunCol,SK=uSky,GR=uGround;light(vP,SC,SK,GR);if(dot(N,uSun)>-.3)SC*=veil(vP,uSun);float dp=damp(vP),gloss=shine(vP),wt=max(uWet,dp)*step(.5,gloss),sh=shade(vP+N*.012,uSun),nr=near(vP,N);
 float far1=min(1.,lod*.6),id=mix(hash(vec3(floor(vUV.x*96.),7.,3.)),hash(vec3(floor(vUV.x*(lod>1.8?8.:16.)),7.,3.+floor(vR.z*90.))),far1),wide;{vec3 w=vec3(vR.z*85.,vR.x*85.,vR.y*7.);if(vM==${COMBED}){vec3 d=vR-${v3(to)},k=${v3(up)};float l=length(d);d-=k*dot(d,k);w=d/max(length(d),1e-4)*8.+k*l*6.;}wide=.65*noise(w)+.35*noise(w*2.7+5.);}vec3 col=mix(${v3(root)},${v3(tip)},clamp(vM==${LOCK}?-.16+.60*id+.22*gap+1.9*(wide-.30):-.12+.66*id+.22*gap+1.05*(wide-.26),0.,1.))*(1.-.42*wt)*(vM==${COMBED}?mix(.58,1.,ss(.0,.24,vUV.y+.10*(id-.5))):vM==${LOCK}?mix(1.,.86,ss(.5,1.,vUV.y)):1.);/* darker where it grows */
 vec3 T=normalize((dy*ux.x-dx*uy.x)*sign(uy.y*ux.x-ux.y*uy.x)+N*1e-5);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.1);T=normalize(T-N*dot(T,N));
 vec3 H=normalize(uSun+V);float th=dot(normalize(T+N*(.08+.12*(id-.5))),H),t2=dot(normalize(T-N*.14),H),tl=dot(T,uSun),ng=dot(N,uSun),ao=mix(.80,1.,ss(0.,.5,vUV.y))*mix(vM==${LOCK}?.55:.72,1.05,ss(.25,.6,wide))*mix(.80,1.,gap)*vAO*nr,back=ss(.2,-.8,ng)*pow(max(0.,dot(-V,uSun)),3.);
 ao=mix(.40,1.,ao);/* pale hair hands the light on from strand to strand: it is never black in the shade [estimated] */float fl=mix(clamp(ng*.7+.3,0.,1.),sqrt(max(0.,1.-tl*tl)),.40)*sh*ss(-.45,.25,ng);
 vec3 c=col*(SC*fl*.92+mix(GR,SK,.5+.5*N.y)*ao)+col*SC*back*.35+gloss*SC*sh*ss(-.1,.3,ng)*ao*(.05*pow(max(0.,1.-th*th),mix(38.,20.,far1))+col*.26*pow(max(0.,1.-t2*t2),9.));
 o=vec4(tone(far(shore(c,vP,vR,SK*1.1+SC*(.26+.62*max(ng,0.))),vP,uEye)),1);}
void main(){if(vM==${LOCK}||vM==${COMBED}||vM==${LOOSE}){lock();return;}vec3 N=normalize(vN),V=normalize(uEye-vP);`);
  return [V, F];
}
// The surface of a wetsuit, for look() of a rider: thick soft cloth, sewn panels, creases where a joint folds it. Needs p, n, px, a, z and s, and what the names say: SHG and AXG of person.js
export const NEOPRENE = (SHG: string, AXG: string) => `
uniform vec4 uFold,uBend;
float rib(float x,float w){float t=abs(fract(x/w)-.5)*2.;return t*t*(3.-2.*t)-1.;} // 0 on the ridge, -1 in the crease
float bell(float x){return exp(-x*x);}
float rib2(float x,float w,vec3 p){return rib(x,w)*ss(.30,.62,noise(p*vec3(19,31,19)+3.));} // a fold ends somewhere
float creases(vec3 p,vec3 n){vec3 a=vec3(p.xy,abs(p.z)),r=a-${SHG};float al=dot(r,${AXG}),R=step(0.,p.z),wv=noise(p*22.),h=0.;r-=${AXG}*al;
 if(a.z>.20&&p.y>.90){float b=mix(uBend.y,uBend.x,R);h+=.0013*b*bell((al-.293)/.042)*ss(-.35,.5,n.x)*rib(al+.35*abs(p.y*.4)+.018*wv,.017);h+=.0011*(.35+b)*bell((al-.085)/.05)*ss(.3,-.6,n.y)*rib(al*.8+r.x*.5+.02*wv,.019);h+=.0008*bell((al-.45)/.05)*rib2(al+.03*wv,.021,p);}
 else if(p.y<.80){float b=mix(uBend.w,uBend.z,R);h+=.0030*b*bell((p.y-.515)/.055)*ss(.25,-.5,n.x)*rib2(p.y+.25*abs(a.z-.12)+.03*wv,.026,p);h+=.0010*bell((p.y-.19)/.055)*rib2(p.y+.3*p.x+.03*wv,.024,p);}
 else{float side=max(uFold.z*sign(p.z),0.);h+=.0026*uFold.x*bell((p.y-1.075)/.075)*ss(-.1,.6,n.x)*rib2(p.y+.22*a.z+.045*wv,.036,p);h+=.0026*side*bell((p.y-1.07)/.07)*ss(.2,.8,abs(n.z))*rib2(p.y+.040*wv,.032,p);h+=.0020*abs(uFold.y)*bell((p.y-1.10)/.09)*rib2(p.y+sign(uFold.y)*p.z*.7+.045*wv,.040,p);
  h+=.0026*uFold.w*bell((p.y-.895-.45*(a.z-.10))/.035)*ss(-.2,.4,n.x)*ss(.02,.06,a.z)*rib2(p.y-.45*a.z+.022*wv,.023,p);
  vec2 k=vec2(p.y-1.335,a.z-.150);h+=.0015*bell(length(k)/.075)*rib(atan(k.x,-k.y)*.030+.006*wv,.0115);} /* drawn to the armpit */
 return h+.0010*noise(p*vec3(24,12,24));}
// A flat seam: a shallow ditch with a thread that goes to and fro across it. d: how far from it, l: along it. x: height, y: thread
vec2 seam(float d,float l,float px){float w=.0021,z=(abs(fract(l/.0046)-.5)*4.-1.)*w*.8,t=1.-ss(.00045,.00095+px*.4,abs(d-z));return vec2(-.0005*(1.-ss(w*.5,w*1.5+px,abs(d)))+.00035*t,t*(1.-ss(.0008,.0022,px)));}
void neoprene(vec3 p,vec3 n,float px,bool front,vec3 c,inout Surf s){vec3 a=vec3(p.xy,abs(p.z));float z=a.z,mid=1.-ss(.003,.012,px),fine=1.-ss(.0003,.0012,px),al=dot(a-${SHG},${AXG});
 float h=creases(p,n);vec2 e=vec2(0);if(mid>0.){
 if(p.y>.99&&z<.21)e+=seam(z-.098-.55*max(0.,1.445-p.y)+.9*max(0.,p.y-1.445),p.y,px)*step(1.30,p.y); // from the neck to the armpit
 if(z>.085&&al<.06&&p.y<1.30||p.y<.96&&z>.13)e+=seam(p.x+.014,p.y,px);if(p.y<.80&&z<.115)e+=seam(p.x-.006,p.y,px);
 if(al>.05&&z>.21)e+=seam(dot(a-${SHG}-${AXG}*al,vec3(1,0,0)),al,px)*step(n.y,0.);}
 h*=z>.20&&p.y>.90?ss(.009,.003,px):ss(.02,.006,px);s.h+=h+e.x*mid;float d=ss(-.0002,-.0022,h);
 s.col=c*(.93+.10*noise(p*60.))*(1.-.34*d)*(1.+.30*e.y)+e.y*.035;s.ao*=1.-.42*d;s.rough=.60;s.f0=.028;s.h+=.00004*(sin(p.y*4200.+2.*sin(z*2100.)))*fine;float pit=bell(length(vec2((a.y-1.29)*.8,a.z-.165))/.062);s.ao*=1.-.75*pit;s.rough=mix(s.rough,1.,pit);s.f0*=1.-pit;if(!front)s.col*=.5;} // under the arm there is no sky to mirror
`;
