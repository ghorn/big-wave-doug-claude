// The hand wing: a blown-up leading edge and middle strut, cloth between them that the wind fills, two handles. One mesh and two draw calls, tubes and cloth; the cloth is shaped in the vertex shader, so it costs no script.
// Origin at its middle, x to the leading edge, y away from the rider (the way it pulls), z the span; the grips lie at x = 0.30 and -0.32, y = -0.20. Drawn for 5 m2 on a span of 3.45 m, as src/ride/gear.js has it.
// Sizes as is usual for wings of 4 to 6 m2 (chosen, not taken from one maker's sheet): leading edge 20 cm thick in the middle and 7 at the tips, strut 15 to 9 cm, tips 0.4 m higher than the middle (they rise away from him: seen from the front it is a flat V, so that he looks out under it).
import { sub, add, scale, cross, norm, dot } from '../math.js';
import { compile, paintCode, qrot, SHADOW, SHADOW_IN } from './body.js'; import { AIR, WATER, setAir } from './air.js';
const CLOTH = 0, TUBE = 1, STRUT = 2, GRIP = 6, CORD = 7;
export const HALF = 1.725, AREA = 5, X0 = 0.97, X1 = -1.06; // half the span; where the leading edge tube and the cloth end on the strut
// the leading edge: place of the middle of the tube, and its radius. s: -1 to 1 along the span
export const edge = s => { const a = Math.abs(s); return [X0 - 1.40 * a ** 3.0, 0.40 * a ** 1.7, HALF * s]; }, thick = s => 0.103 - 0.067 * Math.abs(s) ** 1.5, tail = s => { const a = Math.abs(s); return X1 + 0.42 * a + 0.10 * Math.sin(Math.PI * a) + 0.19 * a ** 10; };
const strut = u => [X0 - 0.05 + (X1 - X0 + 0.07) * u, 0.115 - 0.070 * u + 0.05 * Math.sin(Math.PI * u ** 0.75) - 0.094 + 0.030 * u, 0], stout = u => 0.076 - 0.030 * u;
// the outline, for the cloth here and for its shadow on the water (marks.js)
export const OUTLINE = `float lead(float a){return ${X0}-1.40*a*a*a;}float rise(float a){return .40*pow(a,1.7);}float bulk(float a){return .103-.067*pow(a,1.5);}float trail(float a){return ${X1}+.42*a+.10*sin(3.14159*a)+.19*pow(a,10.);}`;
// The cloth at (s, c), c from 0 at the leading edge to 1 at the trailing edge. uWind: how full (1 taut, below 0 blown in from behind), how slack, how hard it is pressed, the clock of the waves that run through it.
const FORM = `uniform vec4 uWind;${OUTLINE}
float flex(float a){return .09*a*a*uWind.z;}
vec3 cloth(float s,float c){float a=abs(s),r=bulk(a),x0=lead(a)-.1*r,x1=trail(a),w=x0-x1,h=1.-min(a/.46,1.),lobe=1.-h*h*sqrt(h),k=sin(3.14159*pow(c,.75));
 float y=rise(a)+flex(a)+mix(r*.99,.045*(1.-a),c)+k*mix(.05,uWind.x*.115*w,lobe)+(.05+.10*uWind.z)*a*a*w*c;
 float from=1.-uWind.y*1.05,e=smoothstep(from,from+.75,c)*uWind.y,q=c*7.5-uWind.w;y+=lobe*w*(e*(.050*sin(q+s*4.)+.022*sin(q*1.7+s*11.+1.))+.0035*c*c*sin(q*3.1+s*17.)*(.4+uWind.y));
 return vec3(mix(x0,x1,c),y,${HALF}*s);}`;
class Net { constructor() { this.pos = []; this.nor = []; this.tag = []; this.tri = []; } get n() { return this.pos.length / 3; }
  put(part, w, p, n) { this.pos.push(...p); this.nor.push(...n); this.tag.push(part, w); }
  // a tube along a path, with rounded ends
  tube(part, path, r, k, ends = true) { let side = null; const o = this.n, L = path.length, R = path.map((p, i) => typeof r === 'function' ? r(i / (L - 1)) : r), rows = []; path.forEach((p, i) => { const d = norm(sub(path[Math.min(i + 1, L - 1)], path[Math.max(i - 1, 0)])), u = norm(cross(d, side ? cross(side, d) : Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), w = i / (L - 1), e = !ends ? 0 : i === 0 ? -1 : i === L - 1 ? 1 : 0; side = u; const caps = e ? [[0, 1], [0.7, 0.72], [1, 0.04]] : [[0, 1]]; for (const [out, wide] of e < 0 ? caps.reverse() : caps) rows.push([add(p, scale(d, e * out * R[i])), u, v, R[i] * wide, w, scale(d, e * out), wide]); });
    for (const [p, u, v, q, w, d, wide] of rows) for (let j = 0; j < k; j++) { const a = j / k * 2 * Math.PI, n = add(scale(u, Math.cos(a)), scale(v, Math.sin(a))); this.put(part, w, add(p, scale(n, q)), norm(add(scale(n, wide), d))); }
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < k; j++) { const a = o + (i - 1) * k + j, b = o + (i - 1) * k + (j + 1) % k; this.tri.push(a, b, a + k, b, b + k, a + k); } return this; }
}
const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// N, K: cells of the cloth along the span and the chord; M, R: rings along the leading edge and corners of each
export function wingMesh(far = false) { const m = new Net(), [N, K, M, R] = far ? [20, 6, 16, 6] : [40, 13, 30, 12];
  m.tube(TUBE, range(M, u => edge(Math.sin((u - 0.5) * Math.PI) * 0.4 + (u - 0.5) * 1.2)), u => thick(Math.sin((u - 0.5) * Math.PI) * 0.4 + (u - 0.5) * 1.2), R);
  m.tube(STRUT, range(far ? 4 : 14, strut), stout, far ? 5 : 12);
  for (const x of [0.30, -0.32]) { const y = strut((X0 - 0.05 - x) / (X0 - X1 - 0.07))[1] - stout(0.5) + 0.012, P = [[0.135, y], [0.128, -0.140], [0.108, -0.182], [0.075, -0.20], [0, -0.20], [-0.075, -0.20], [-0.108, -0.182], [-0.128, -0.140], [-0.135, y]]; m.tube(GRIP, (far ? P.filter((_, i) => [0, 2, 6, 8].includes(i)) : P).map(([a, h]) => [x + a, h, 0]), far ? 0.018 : 0.0155, far ? 3 : 8, false); }
  if (!far) { m.tube(CORD, range(8, u => [X0 - 0.045, -0.105 - 0.055 * Math.sin(Math.PI * u) ** 0.6, 0.11 * (2 * u - 1)]), 0.010, 6); m.tube(CORD, range(6, u => [X0 - 0.05 - 0.40 * u, -0.155 + 0.085 * u - 0.05 * Math.sin(Math.PI * u), 0.0]), 0.003, 4); m.tube(CORD, range(8, u => [X0 - 0.03 - 0.22 * u, -0.060 - 0.045 * Math.sin(Math.PI * u) + 0.01 * u, 0.045 + 0.012 * u]), 0.007, 6); } // the strap to hold it by when it flags, its line back to the strut, and the hose that fills the strut
  m.solid = m.tri.length; const o = m.n; for (let i = 0; i <= N; i++) { const u = 2 * i / N - 1, s = (0.55 * u + 0.45 * Math.sin(u * Math.PI / 2)) * 0.995; for (let j = 0; j <= K; j++) { const c = j / K; m.put(CLOTH, 0, [s, c, 0], [0, 1, 0]); } } for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = o + i * (K + 1) + j, b = a + K + 1; m.tri.push(a, b, a + 1, a + 1, b, b + 1); } // the cloth comes last: through its windows shows what is behind
  return m; }
// Each rider's own colours: the leading edge and the tips, the field, the stripe, the wedge in the middle
export const COLOURS = { doug: ['#1b2c4d', '#c8481f', '#e8a02c', '#efe5cc'], laird: ['#1a2a4c', '#2f8d94', '#e0901c', '#f0e2c4'], ryan: ['#0f2340', '#17489a', '#e6a623', '#efe5cc'], eleanor: ['#22266f', '#00b4b8', '#ed1364', '#ffdf14'], fabriel: ['#0f1a2c', '#1c4fa8', '#c0281f', '#efe5cc'], brent: ['#262b33', '#f2b51e', '#3f6f8a', '#f2efe6'], ella: ['#131a56', '#0c84ad', '#af4bcc', '#c2ffff'], savannah: ['#5a1c40', '#ff3784', '#cfe04e', '#f7f3e8'] };
const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aT;uniform mat4 uVP;uniform vec3 uAt,uEye;uniform vec4 uQ;uniform float uSize;${WATER}
${FORM}
out vec3 vP,vR,vN;out vec3 vS;flat out int vK;vec3 turn(vec3 v){return v+2.*cross(uQ.xyz,cross(uQ.xyz,v)+uQ.w*v);}
void main(){vK=int(aT.x);vec3 p=aP,n=aN;vS=vec3(0,0,aT.y);if(vK==${CLOTH}){float s=aP.x,c=aP.y,e=.012;p=cloth(s,c);n=normalize(cross(cloth(s+e,c)-cloth(s-e,c),cloth(s,min(1.,c+e))-cloth(s,max(0.,c-e))));if(n.y<0.)n=-n;vS=vec3(s,c,0);}else if(vK==${TUBE}){float a=min(1.,abs(aP.z)/${HALF});p.y+=flex(a);vS.x=aP.z/${HALF};}
 if(vK<${GRIP})p=vec3(p.x*uSize,p.y,p.z*uSize);vR=p;vP=uAt+turn(p);vN=turn(n);gl_Position=seen(uVP,vP,uEye,0.);}`;
const FS = C => `#version 300 es
precision highp float;in vec3 vP,vR,vN,vS;flat in int vK;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform vec4 uQ;uniform float uExp,uSize;uniform vec4 uMan;${SHADOW_IN}
#define ss smoothstep
${FORM}
${SHADOW}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float inside(float a,float b,float x){float e=fwidth(x)+1e-5;return ss(a-e,a+e,x)*(1.-ss(b-e,b+e,x));}
float line(float x,float w){float e=fwidth(x)*.7+1e-5;return ss(w+e,w-e,abs(x))*min(1.,w/e*1.4);}
${AIR}
vec3 turn(vec3 v){return v+2.*cross(uQ.xyz,cross(uQ.xyz,v)+uQ.w*v);}vec3 back(vec3 v){return v+2.*cross(-uQ.xyz,cross(-uQ.xyz,v)+uQ.w*v);}
const vec3 INK=${C[0]},FIELD=${C[1]},STRIPE=${C[2]},WEDGE=${C[3]};
vec3 dye(float a,float c){float b=.09+.46*c,t=.80-.17*c;vec3 k=mix(FIELD,WEDGE,ss(b+fwidth(b-a),b-fwidth(b-a),a));k=mix(k,STRIPE,inside(.035,.085,a-b));k=mix(k,STRIPE,inside(-.075,-.025,a-t));return mix(k,INK,ss(-fwidth(a-t),fwidth(a-t),a-t));}
// what stands between the cloth and the sun: the strut and the leading edge
float ribs(vec3 p,vec3 l){vec3 A=vec3(${X0 - 0.05},.05,0),B=vec3(${X1 + 0.02}-A.x,-.03,0);float bb=dot(B,B),bl=dot(B,l),t0=dot(A-p,l),u=clamp((dot(p-A,B)+max(0.,t0)*bl)/bb,0.,1.),t=max(0.,dot(A+B*u-p,l)),d=length(p+l*t-A-B*u);float s=t<=0.?1.:ss(.045,.085+.03*t,d);
 if(l.x>.02){float q=0.,a=0.;for(int i=0;i<4;i++){a=min(1.,abs(p.z+l.z*q)/${HALF});q=mix(q,max(0.,(lead(a)-p.x)/l.x),.8);}float r=bulk(a);s=min(s,ss(r*.8,r*1.15+.03*q,abs(p.y+l.y*q-rise(a)-flex(a))*l.x/length(l.xy)));}return s;}
// the cloth between a point under it and the sun: how much of it, and its colour
vec4 roof(vec3 p,vec3 l){if(l.y<.03)return vec4(1,1,1,0);float t=0.;vec3 h=p;for(int i=0;i<3;i++){h=p+l*t;float a=min(1.,abs(h.z)/${HALF});t=max(0.,(rise(a)+.12-p.y)/l.y);}h=p+l*t;float a=abs(h.z)/${HALF},c=(lead(min(a,1.))-h.x)/max(.05,lead(min(a,1.))-trail(min(a,1.)));return vec4(a<1.?dye(a,clamp(c,0.,1.)):vec3(1),ss(1.02,.98,a)*ss(-.03,.0,c)*ss(1.02,.99,c));}
void main(){vec3 SC=uSunCol,SK=uSky,GR=uGround;light(vP,SC,SK,GR);vec3 N=normalize(vN),V=normalize(uEye-vP),c,L=back(uSun),q=vec3(vR.x/uSize,vR.y,vR.z/uSize);float aa=length(fwidth(vR))*.7+1e-5,sh=1.,oc=1.,r,f0=.04,thru=0.,alpha=1.;bool under=dot(N,V)<0.;if(under)N=-N;vec3 m=uMan.xyz-vP;float reach=length(m);if(uMan.w>0.){float t=dot(m,uSun);if(t>-uMan.w&&reach*reach-t*t<uMan.w*uMan.w)sh=shade(vP+N*.004,uSun);if(reach<1.5)oc=mix(near(vP,N),1.,ss(1.1,1.5,reach));} // only what lies near him or in his shadow asks for his limbs
 if(vK==${CLOTH}){float s=vS.x,a=abs(s),k=vS.y,w=lead(a)-trail(a),A=a-.10*a*sin(3.14159*k);c=dye(a,k);thru=.62;r=.40;sh*=ribs(q,L);
  float seam=0.,near_=1.,panel=step(.105,k)+step(.74,k);for(int i=0;i<6;i++){float at=i==0?.155:i==1?.31:i==2?.46:i==3?.60:i==4?.735:.86,d=(A-at)*${HALF};seam=max(seam,line(d,.007));near_=min(near_,abs(d));panel+=3.*step(0.,d);}float tone=.94+.12*hash(vec2(panel,4.));seam=max(seam,line((k-.105)*w,.006)*step(a,.93));seam=max(seam,line((k-.74)*w,.006)*step(.155,A)*step(A,.86));
  // pulled thin by the wind it lies in fine creases, fanning out from the two ends of the strut and across the seams
  float fine=1.-ss(.003,.012,aa),z1=0.,z2=0.,z3=0.,pull=clamp(uWind.z,0.,1.);if(fine>0.){vec2 e0=vec2(k*w,a*${HALF}),e1=vec2((1.-k)*w,a*${HALF});float t0=atan(e0.y,e0.x+.02),t1=atan(e1.y,e1.x+.02),l0=length(e0),l1=length(e1);z1=sin(t0*34.+2.*noise(vec2(t0*9.,l0*2.)))*ss(.95,.15,l0)*ss(.03,.15,l0);z2=sin(t1*30.+2.*noise(vec2(t1*8.,l1*2.+7.)))*ss(.85,.12,l1)*ss(.03,.15,l1);z3=cos((k*w+.12*noise(vec2(k*9.,A*30.)))*62.)*exp(-near_*20.)*ss(.0,.012,near_);vec3 X=turn(vec3(1,0,0)),Z=turn(vec3(0,0,1))*sign(s+1e-6);N=normalize(N+fine*(Z*(z1*.13+z2*.12)*(.30+.70*pull)+X*z3*.10+(X*(noise(vR.xz*vec2(5.,3.))-.5)+Z*(noise(vR.xz*vec2(4.,6.)+9.)-.5))*(.10+.25*uWind.y)));}
  c=mix(c,INK,ss(.040,.040-aa,(1.-k)*w)*.75);vec2 g=abs(fract(vR.xz*166.)-.5);float weave=max(ss(.40,.48,g.x),ss(.40,.48,g.y))*ss(.0024,.0008,aa);c*=1.-.10*weave;thru*=1.-.25*weave;c*=1.-.12*seam;thru*=1.-.50*seam;thru*=tone*(.90+.20*noise(vR.xz*vec2(3.,9.)))*(1.+fine*(.10*z1+.09*z2)*(.3+.7*pull)+fine*.08*z3);c*=.5+.5*tone;if(k*w<.03)thru*=.4;
  // a clear pane on each side, in a hem of the leading edge's cloth
  vec2 P=vec2((A-.2325)*${HALF},(k-.545)*w),H=vec2(.118,.30);float R=.05,d=length(max(abs(P)-H+R,0.))+min(max(abs(P.x)-H.x,abs(P.y)-H.y)+R,0.)-R;float hem=ss(.026+aa,.026-aa,d),pane=ss(aa,-aa,d);c=mix(c,INK,hem);thru=mix(thru,.15,hem);if(pane>0.){c=mix(c,vec3(.012,.018,.020),pane);thru*=1.-pane;r=mix(r,.09,pane);f0=mix(f0,.05,pane);alpha=1.-.62*pane;}}
 else if(vK==${TUBE}||vK==${STRUT}){bool beam=vK==${STRUT};float s=beam?0.:abs(vS.x),u=beam?vS.z*2.0:s*${HALF}*1.15,b=beam?.46:.36,i=fract(u/b),d=min(i,1.-i)*b;c=INK;if(!beam){c=mix(c,STRIPE,inside(.60,.625,s)+inside(.635,.642,s));c=mix(c,FIELD,inside(.115,.60,s));}r=.52;f0=.035;thru=.10;
  float under_=beam?0.:q.y-rise(s)-flex(s);c*=1.-.20*line(d,.006);if(!beam)c=mix(c,INK,ss(-.35*bulk(s),-.40*bulk(s),under_)*.9);float fine=1.-ss(.004,.014,aa);vec3 D=turn(vec3(beam?1.:-.5*s,0.,beam?0.:sign(vS.x)));N=normalize(N+fine*D*(sin(atan(q.y,q.z+q.x)*22.)*.05*exp(-d*22.)+.10*(noise(vec2(u*14.,q.y*30.))-.5)));c*=.96+.08*noise(vR.xz*300.)*ss(.003,.001,aa);
  if(beam&&q.y<0.)for(int j=0;j<4;j++){float x=j==0?.435:j==1?.165:j==2?-.185:-.455;c=mix(c,vec3(.012),ss(.050+aa,.050-aa,length(vec2(q.x-x,q.z*1.2))));}
  vec4 h=roof(q+back(N)*.01,L);if(q.y<rise(s)+flex(s)+.8*bulk(s)*(beam?.6:1.)){SC*=mix(vec3(1),h.rgb*.34,h.a);}}
 else{c=vK==${GRIP}?vec3(.016,.017,.019):INK*.6+.01;if(vK==${GRIP})c*=.75+.5*ss(.2,.8,fract(q.x*110.))*ss(.003,.001,aa);r=.72;f0=.03;vec4 h=roof(q,L);SC*=mix(vec3(1),h.rgb*.34,h.a);}
 vec3 M=reflect(-V,N);float nl=max(dot(N,uSun),0.),bl=max(-dot(N,uSun),0.),nh=max(dot(N,normalize(uSun+V)),0.),a=max(r*r*r*r,2e-4),d=nh*nh*(a-1.)+1.,F=f0+(1.-f0)*pow(1.-max(dot(N,V),0.),5.)*(1.-r),on=pow(max(dot(-V,uSun),0.),5.);
 vec3 sky=mix(GR,SK,.5+.5*N.y),other=mix(GR,SK,.5-.5*N.y),glow=pow(c,vec3(1.12))*vec3(1.06,1.,.90)*thru;
 c=c*(SC*nl*sh*(1.-.35*thru)+sky*oc*(1.-.3*thru))+glow*(SC*bl*sh*(1.+1.1*on)+other*.75)+SC*nl*sh*a/(3.14*d*d)*f0*.3+mix(GR,SK,ss(-.2,.3,M.y))*F*(1.-r*.8);
 c=far(c,vP,uEye);c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),alpha);}`;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { const f = clamp((v - a) / (b - a), 0, 1); return f * f * (3 - 2 * f); }, D = Math.PI / 180;
// What the wind makes of the cloth: [full, slack, pressed, how fast the waves run]. wind: the air past it in the wing's own axes, m/s. Without one it is drawn well filled.
export function fill(wind) { if (!wind) return [1, 0, 0.7, 24]; const v = Math.hypot(wind[0], wind[1]), a = Math.atan2(wind[1], -wind[0]), some = ss(1, 4, v), full = clamp(a / (8 * D), -0.6, 1); return [0.35 + (full - 0.35) * some, some * (1 - ss(3 * D, 10 * D, Math.abs(a))), clamp(v * v / 160, 0, 1.3) * Math.max(0, full), 5 + 2.2 * v]; }
// draw(view, { p, q, rider, wind, area }): rider is the figure whose shadow falls on it, wind the air past him in the world [m/s], area the size of the wing [m2]
export function createWing(gl, { art = 'doug' } = {}) {
  const P = compile(gl, VS, paintCode(FS(COLOURS[art] || COLOURS.doug))), parts = [wingMesh(), wingMesh(true)], n = parts[0].n + parts[1].n, v = new Float32Array(8 * n), ix = [], from = []; let o = 0; for (const m of parts) { from.push([ix.length, m.solid, m.tri.length - m.solid]); for (let i = 0; i < m.n; i++) { v.set(m.pos.slice(3 * i, 3 * i + 3), 8 * (o + i)); v.set(m.nor.slice(3 * i, 3 * i + 3), 8 * (o + i) + 3); v.set(m.tag.slice(2 * i, 2 * i + 2), 8 * (o + i) + 6); } for (const i of m.tri) ix.push(i + o); o += m.n; }
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); for (const [i, k, at] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, at); } gl.bindVertexArray(null);
  const now = new Float32Array([1, 0, 0.7, 0]); let last = null;
  return { kind: 'wing', wear() {}, triangles: (from[0][1] + from[0][2]) / 3, state: now, draw(view, { p, q, rider = null, wind = null, area = AREA }) { const u = P.u, t = view.t ?? null, want = fill(wind && qrot([-q[0], -q[1], -q[2], q[3]], wind)), dt = t === null || last === null ? -1 : t - last, k = dt >= 0 && dt < 0.5 ? 1 - Math.exp(-dt / 0.12) : 1; for (let i = 0; i < 3; i++) now[i] += (want[i] - now[i]) * k; if (dt > 0 && dt < 0.5) now[3] = (now[3] + dt * want[3]) % (20 * Math.PI); last = t; // 20 pi: every wave in it (1, 1.7 and 3.1 times the clock) has then come round
    gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, view.vp); if (rider) { rider.shadow(gl, u); gl.uniform4f(u.uMan, ...rider.solved.hips, 1.15); } else gl.uniform4f(u.uMan, 0, 0, 0, 0); gl.uniform3fv(u.uAt, p); gl.uniform4fv(u.uQ, q); gl.uniform1f(u.uSize, Math.sqrt(area / AREA)); gl.uniform4fv(u.uWind, now); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSun, norm(view.sun)); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uGround, view.ground); gl.uniform1f(u.uExp, view.exposure ?? 0.92); setAir(gl, u, view);
    const m = view.vp, f = Math.hypot(m[1], m[5], m[9]), size = f * gl.drawingBufferHeight / 2 * 3.45 / Math.max(1, Math.hypot(...sub(p, view.eye))), [a, b, c] = from[size < 140 ? 1 : 0]; gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.drawElements(gl.TRIANGLES, b, gl.UNSIGNED_SHORT, 2 * a); gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, c, gl.UNSIGNED_SHORT, 2 * (a + b)); gl.bindVertexArray(null); gl.disable(gl.BLEND); }, dispose() { gl.deleteVertexArray(vao); gl.deleteBuffer(vb); gl.deleteBuffer(ib); gl.deleteProgram(P.p); } };
}
