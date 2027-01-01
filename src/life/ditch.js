// Doug's Ditch, the place: a straight canal through a salt desert, and beside it a steam locomotive that pulls a plough through the water. docs/DITCH.md. Pictures only: nothing here touches the water or the ride, and it is loaded for this place alone.
//   const D = new Ditch(engine); await D.ready();   engine.extras.push(D);   D.lie({ o, way, side, wide, edge, face, speed });   how it lies, once for each size;   D.at = t => s;   where the plough is, m along the canal, at time t
// The canal's own frame: s along it, the way the engine runs; y up from still water; q across from the middle, + to the bank with the track.
import { createAir } from '../play/sea.js'; import { AIR, setAir } from '../play/air.js'; import { linked } from '../steps.js'; import { layTiles, layLine, layInk } from '../tiles.js';
import { diesel, electric } from './commuter.js';
import { train, tail, foilAt, palm, pole, plough, trestle, dialArt, chalkMark, chalkArt, chalkSize, CHALK, PITCH } from './ditch-things.js';
export const SLOPE = 0.22, COPE = 0.7, TRACK = 6, ROUND = 374 /* m after which everything along the canal is the same again: 17 palms, 11 poles, 34 squares of salt */, PALMS = 22, POLES = 34, FAR = 24000;
// Our own estimate. What the wave carries off, per metre of canal rho g H^2 / 8 times the width, has to be pulled at the speed of the engine; an old engine of this size gives some 750 kW at the hook.
export const enginesFor = (face, wide, speed) => Math.max(1, Math.round(1025 * 9.81 * face * face / 8 * wide * speed / 750e3)), SHOWN = 40;
// From 3 m on the track climbs on a trestle, or the wave would hide the train that makes it
const CHALKS = 22; // m from one chalk mark to the next: all the same one, so that it is in view wherever he rides
const MOST = 256; // pieces of steam and spray at most
export const banks = face => ({ wide: Math.max(38, 19 * face), edge: Math.max(1.15, 0.9 * face), rise: face > 3 ? 2.6 * (face - 3) + 3 : 0 }), BEHIND = 25.8 /* m from the plough back to the engine, which pushes the wagon with the arm: so both are in the picture of who rides */, FEET = 17;
const HEAD = `#version 300 es
precision highp float;`, FRAME = `uniform mat4 uVP;uniform vec4 uO;uniform vec4 uD;vec3 world(vec3 p){return vec3(uO.x+uD.x*p.x+uD.z*p.z,p.y,uO.z+uD.y*p.x+uD.w*p.z);}vec3 turn(vec3 n){return vec3(uD.x*n.x+uD.z*n.z,n.y,uD.y*n.x+uD.w*n.z);}`, TONE = `vec4 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);}`;
// The ground. aP: s, y, q, and what it is made of: 0 salt, 1 the tiled wall, 2 its kerb, 3 the bed of the track, 4 the hills far off
const GVS = `${HEAD}layout(location=0)in vec4 aP;out vec3 vW,vL;flat out float vM;${FRAME}void main(){vec3 w=world(aP.xyz);vW=w;vL=aP.xyz;vM=aP.w;gl_Position=uVP*vec4(w,1);}`;
const GFS = `${HEAD}in vec3 vW,vL;flat in float vM;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround,uN;uniform float uExp,uHold;uniform vec4 uC;uniform sampler2D uSalt;
${AIR}${TONE}
float line(float x,float w,float f){x=abs(fract(x+.5)-.5);return (1.-smoothstep(w,w+f,x))*min(1.,w*2.5/max(f,1e-4)+.12);} // a joint, as wide as a pixel at least and paler then
void main(){vec3 N=vec3(0,1,0),c;vec2 p=vec2(vL.x,vL.z);
 if(vM<.5||vM>2.5&&vM<3.5){vec4 a=texture(uSalt,p/11.),b=texture(uSalt,p.yx/187.+.3);float nr=1.-smoothstep(12.,70.,length(vW-uEye));c=vec3(.56,.525,.47)*(.74+.34*b.a+.22*(a.b-.5)*nr+.18*(a.g-.5));c*=1.-.26*a.r*nr;c*=1.-.22*smoothstep(.55,1.,b.r)*(1.-smoothstep(60.,260.,length(vW-uEye)));c=mix(c,vec3(.70,.68,.64),.45*smoothstep(.45,.75,b.b*.4+b.g*.7));N=normalize(vec3((a.g-.5)*.16,1,(a.a-.5)*.16));
  if(vM>2.5){float z=p.y-uC.y,f=fwidth(p.x)*1.6;vec3 st=vec3(.30,.27,.24)*(.55+.9*a.g);float d=abs(fract(p.x/.6111)-.5)*.6111;float sl=(1.-smoothstep(.125,.13+f,d))*(1.-smoothstep(1.28,1.30,abs(z)));sl=mix(sl,.42*(1.-smoothstep(1.28,1.30,abs(z))),smoothstep(.25,.8,f));c=mix(st,vec3(.085,.062,.045)*(.7+.6*a.g),sl);c=mix(c,vec3(.52,.49,.44),smoothstep(1.45,1.9,abs(z)+.35*(a.g-.5)));}}
 else if(vM<1.5){N=uN*sign(vL.z);N.xz*=1.;float y=vL.y,f=fwidth(y)*.8,g=fwidth(p.x)*.8;float j=max(line(y/.25,.012,f*4.),line(p.x/.5+.5*floor(mod(y/.25+.5,2.)),.006,g*2.));vec4 a=texture(uSalt,vec2(p.x,y*2.)/11.);
  c=mix(vec3(.60,.64,.61),vec3(.44,.57,.56),step(.5,fract(floor(y/.25+.5)*.5+floor(p.x/.5+.5)*.5))*.35)*(.90+.14*a.b);float m=y/1.;c=mix(c,vec3(.045,.17,.20),1.-smoothstep(.06,.06+f,abs(fract(m+.5)-.5)));if(y>5.875&&y<6.125)c=vec3(.52,.035,.02);c=mix(c,vec3(.28,.33,.31),j*.75);if(uHold<99.&&vL.z<0.)c=mix(c,vec3(.75,.16,.01),1.-smoothstep(.03,.03+f*1.3,abs(y-uHold)));c*=mix(.62,1.,smoothstep(.05,.45,y+.15*a.g));} // a dark row for every metre, a red one at six; wet above the water
 else if(vM<2.5){vec4 a=texture(uSalt,p/5.5);float f=fwidth(p.x);c=vec3(.50,.47,.42)*(.80+.3*a.g)*(1.-.5*line(p.x/2.,.006,f*.8));}
 else{float h=vL.y;c=mix(vec3(.24,.20,.19),vec3(.42,.36,.33),h/900.);N=normalize(vec3(.3*sin(vL.x*.0021)+.4*sin(vL.x*.0057),.8,.55*-sign(vL.z)));}
 float nl=max(dot(N,uSun),0.);vec3 l=c*(uSunCol*nl+mix(uGround,uSky,.5+.5*N.y));o=tone(far(l,vM>3.5?uEye+(vW-uEye)*.36:vW,uEye));}`;
// Whatever stands or runs. aM: middle of the wheel, how it moves, and how far it turns or follows; aI: where, and how large; uCrank: angle of the driving wheels, their radius, that of the crank. uFlat: 1 when it is laid on the ground as a shadow
// For each palm, aJ.y adds a bend and aJ.z stretches only the trunk. The entire crown moves together.
const VS = `${HEAD}layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 aM;layout(location=4)in vec4 aI;layout(location=5)in vec4 aJ;out vec3 vW,vN,vC,vL;flat out float vM;uniform vec4 uCrank,uFlat;uniform vec3 uSun;${FRAME}
void main(){vec3 p=aP,n=aN;float k=aM.z;if(k>.5){float a=-uCrank.x;if(k<1.5){a*=uCrank.y/aM.w;float c=cos(a),s=sin(a);p.xy=aM.xy+mat2(c,s,-s,c)*(p.xy-aM.xy);n.xy=mat2(c,s,-s,c)*n.xy;}else{if(p.z<0.)a+=1.5708;p.x+=uCrank.z*cos(a);p.y+=uCrank.z*sin(a)*aM.w;}}
 if(aJ.z>0.){float len=4.2;float t=aC.a>.24?1.:clamp((p.y-.7)/len,0.,1.);
  if(t>0.&&t<1.)n.y=(n.y-n.x*2.*aJ.y*t/len)/aJ.z;
  p.x+=aJ.y*t*t;p.y+=len*(aJ.z-1.)*t;}
 float c=cos(aJ.x),s=sin(aJ.x);p*=aI.w;p.xz=mat2(c,s,-s,c)*p.xz;n.xz=mat2(c,s,-s,c)*n.xz;p+=aI.xyz;vL=vec3(p.x,aP.y,p.z);p=world(p);n=turn(n);if(uFlat.x>.5){p-=uSun*(max(p.y-uFlat.y,0.)/max(uSun.y,.12));p.y=uFlat.y+.02;}
 float m=floor(aC.a*255.+.5);vM=floor(m/16.);vC=vM>2.5&&vM<3.5?aC.rgb:pow(aC.rgb,vec3(2.2));vN=n;vW=p;gl_Position=uVP*vec4(p,1);}`;
const FS = `${HEAD}in vec3 vW,vN,vC,vL;flat in float vM;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform vec4 uFlat,uC;uniform float uExp;uniform sampler2D uArt;
${AIR}${TONE}
void main(){vec3 V=normalize(uEye-vW),N=normalize(vN),c=vC;
 float g=vM<.5?.12:vM<1.5?.55:vM<2.5?1.:.1;if(vM>2.5&&vM<3.5){vec4 a=texture(uArt,vC.rg);if(a.a<.03)discard;c=a.rgb/a.a;c=mix(vec3(.55,.60,.58),c*c,min(1.,1.5*a.a));} /* chalk far off runs together with the pale tiles */ if(dot(N,V)<0.)N=-N;
 float nl=max(dot(N,uSun),0.),nh=max(dot(N,normalize(uSun+V)),0.),f=pow(1.-max(dot(N,V),0.),4.);if(vM>3.5)nl=.55*nl+.45*max(dot(-N,uSun),0.); /* leaves let light through */
 vec3 up=mix(uGround,uSky,.5+.5*N.y),R=reflect(-V,N),sh=mix(uGround,uSky,smoothstep(-.15,.25,R.y));vec3 l=vM>1.5&&vM<2.5?c*(uSunCol*nl*.25+up*.25)+c*sh*(.45+.3*f):c*(uSunCol*nl+up);
 l+=g*(uSunCol*nl*pow(nh,vM>1.5?70.:36.)*(vM>1.5?1.2*c:vec3(.45))+(vM>1.5?vec3(0):sh*(.03+.35*f)));o=tone(far(l,vW,uEye));}`;
const SFS = `${HEAD}in vec3 vW,vN,vC,vL;flat in float vM;out vec4 o;uniform vec4 uC;uniform vec3 uShade;uniform vec4 uO,uD;void main(){float q=(vW.x-uO.x)*uD.z+(vW.z-uO.z)*uD.w;if(abs(q)<uC.x)discard;o=vec4(uShade,1);}`; // over the water there is no ground to lie on
// Steam, and the spray at the plough: round soft pieces that face the eye. aQ: corner; aI: where, and half its size; aJ: how much is there, which piece, how white, how drawn out along the canal
const PVS = `${HEAD}layout(location=0)in vec2 aQ;layout(location=4)in vec4 aI;layout(location=5)in vec4 aJ;out vec2 vQ;out vec3 vW;flat out vec4 vJ;uniform vec3 uRight,uUp;${FRAME}void main(){float a=aJ.y*6.283,c=cos(a),s=sin(a);vec3 w=world(aI.xyz)+(uRight*aQ.x+uUp*aQ.y)*aI.w;w+=turn(vec3(1,0,0))*aJ.w*dot(turn(vec3(1,0,0)),uRight)*aQ.x*aI.w;vQ=aQ;vW=w;vJ=aJ;gl_Position=uVP*vec4(w,1);}`;
const PFS = `${HEAD}in vec2 vQ;in vec3 vW;flat in vec4 vJ;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround,uRight,uUp;uniform float uExp;uniform sampler2D uSalt;
${AIR}${TONE}
void main(){float r=dot(vQ,vQ);if(r>1.)discard;float a=vJ.y*6.283;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*vQ;vec4 n=texture(uSalt,q*.21+vJ.y*7.),m=texture(uSalt,q*.09+vJ.y*3.);float d=.55*n.a+.45*m.a,k=smoothstep(.0,.55,(1.-r)*1.15+(d-.5)*1.5-.28)*(vJ.z>.97?(1.-r)*(1.-r)*smoothstep(.3,.62,n.g*.45+n.a*.35+.2*m.a+.1):1.)*vJ.x*smoothstep(1.5,7.,length(vW-uEye));if(k<.004)discard;
 vec3 F=normalize(uEye-vW),N=normalize(uRight*vQ.x+uUp*vQ.y+F*sqrt(1.-r)+(n.g-.5)*uUp*1.2);float nl=.5+.5*dot(N,uSun),b=max(dot(-F,uSun),0.);vec3 l=vJ.z*(uSunCol*(.10+.72*nl*nl+.5*pow(b,8.)*(1.-k))+mix(uGround,uSky,.55+.45*N.y)*.85);o=tone(far(l,vW,uEye));o*=k;}`;
export class Ditch {
  train = 'steam';
  constructor(e, full = true) { this.e = e; this.full = full; this.M = {}; this.G = null; this.tris = this.draws = 0; this.at = () => 0; this.air = createAir(e); }
  // The programs, pictures and meshes; all of it while loading, then each is drawn once, so that nothing starts during a ride
  async ready() {
    const e = this.e, gl = e.gl; this.P = { ground: e.program(GVS, GFS, []), thing: e.program(VS, FS, []), shade: e.program(VS, SFS, []), puff: e.program(PVS, PFS, []) }; this.salt = saltTexture(gl); this.art = gl.createTexture(); await linked(e, Object.values(this.P));
    if (this.full) { this.mesh('train', train(), 1); this.mesh('diesel', diesel(), 1); this.mesh('electric', electric(), 1); this.mesh('tail', tail(), SHOWN); this.mesh('palm', palm(), 40); } this.mesh('pole', pole(), 40); this.quad(); return this;
  }
  mesh(name, m, most) { const gl = this.e.gl, was = this.M[name]; if (was) this.drop(was); const vao = gl.createVertexArray(), bufs = [], buf = (data, to = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(to, b); if (typeof data === 'number') gl.bufferData(to, data, gl.DYNAMIC_DRAW); else gl.bufferData(to, data, gl.STATIC_DRAW); return b; }, at = (l, n, s, o, div = 0, type = gl.FLOAT) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, type, type !== gl.FLOAT, s, o); gl.vertexAttribDivisor(l, div); };
    gl.bindVertexArray(vao); buf(new Float32Array(m.v)); at(0, 3, 24, 0); at(1, 3, 24, 12); buf(new Uint8Array(m.c)); at(2, 4, 4, 0, 0, gl.UNSIGNED_BYTE); buf(new Float32Array(m.moves)); at(3, 4, 16, 0); const ib = this.ones(buf, at, most); buf(new Uint16Array(m.i), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); this.M[name] = { vao, ib, n: m.i.length, most, d: new Float32Array(most * 8), k: 0, bufs, tris: m.i.length / 3 }; }
  ones(buf, at, most) { const b = buf(most * 32); at(4, 4, 32, 0, 1); at(5, 4, 32, 16, 1); return b; }
  quad() { const gl = this.e.gl, vao = gl.createVertexArray(), most = MOST, q = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, most * 32, gl.DYNAMIC_DRAW); for (const l of [4, 5]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 4) * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null); this.M.puff = { vao, ib, n: 4, most, d: new Float32Array(most * 8), k: 0, bufs: [q, ib], tris: 2 }; }
  drop(m) { const gl = this.e.gl; gl.deleteVertexArray(m.vao); m.bufs.forEach(b => gl.deleteBuffer(b)); }
  // without the train and the rest there is only the pole
  put(name, s, y, q, size = 1, yaw = 0, b = 0, c = 0, d = 0) { const m = this.M[name]; if (m && m.k < m.most) m.d.set([s, y, q, size, yaw, b, c, d], 8 * m.k++); }
  // How it lies. Called while loading or behind the strip of a new size, never in a ride: it makes meshes and a picture
  lie(L) {
    this.L = L; layTiles('ditch', L.o, [Math.cos(L.way), Math.sin(L.way)], L.depth); this.marked = null; this.mesh('chalk', chalkMark(SLOPE, L.side, L.edge), 24); this.needs = enginesFor(L.face, L.wide, L.speed); if (this.full) { this.mesh('plough', plough(L), 1); if (L.rise) this.mesh('trestle', trestle(L.rise), 48); else if (this.M.trestle) { this.drop(this.M.trestle); delete this.M.trestle; } } const gl = this.e.gl; gl.bindTexture(gl.TEXTURE_2D, this.art); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dialArt(this.needs)); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const w = L.wide / 2, h = L.edge, top = w + SLOPE * h, tr = top + COPE + TRACK, v = [], CUTS = [0, 40, 120, 400, 1300, 4000, FAR] /* a strip kilometres long and a hand wide gets a wrong depth, and showed through the wave: short pieces near him */, strip = (a, b, m, S = FAR) => { for (let i = 1; i < CUTS.length && CUTS[i] <= S; i++) for (const g of [1, -1]) { const p = g * CUTS[i - 1], q = g * CUTS[i]; v.push(p, ...a, m, q, ...a, m, p, ...b, m, q, ...a, m, q, ...b, m, p, ...b, m); } }; if (this.G) { gl.deleteVertexArray(this.G.vao); gl.deleteBuffer(this.G.buf); }
    for (const q of [1, -1]) { strip([-1.2, q * (w - 1.2 * SLOPE)], [h + 0.06, q * (top - 0.05)], 1, 4000); strip([h + 0.06, q * (top - 0.05)], [h + 0.06, q * (top + COPE)], 2, 4000); }
    strip([h, -FAR], [h, -top - COPE], 0); strip([h, top + COPE], [h, tr - 2.6], 0); strip([h, tr - 2.6], [h + 0.32, tr - 1.7], 3, 4000); strip([h + 0.32, tr - 1.7], [h + 0.32, tr + 1.7], 3, 4000); strip([h + 0.32, tr + 1.7], [h, tr + 2.6], 3, 4000); strip([h, tr + 2.6], [h, FAR], 0);
    const hill = (i, k) => 260 + 210 * Math.sin(i * 0.83 + k) + 150 * Math.sin(i * 2.17 + 2 * k) + 90 * Math.sin(i * 5.3 + k * 5) + 60 * Math.sin(i * 11.9); // a ring of low ranges, by eye; lower near the ends of the canal
    for (let i = 0; i < 160; i++) { const p = (j, up) => { const a = j / 160 * 2 * Math.PI, gap = Math.min(1, Math.abs(Math.sin(a)) * 3.5) * 0.45 + 0.55, y = up ? h + Math.max(0, hill(j % 160, 1.3)) * 1.7 * gap : h - 20; return [15000 * Math.cos(a), y, 15000 * Math.sin(a), 4]; }; v.push(...p(i, 0), ...p(i + 1, 0), ...p(i, 1), ...p(i + 1, 0), ...p(i + 1, 1), ...p(i, 1)); }
    const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); this.G = { vao, buf, n: v.length / 4 };
  }
  // The line to hold, on the wall where the wave is unbroken and on the wave: m over still water, or null. A number for two programs that are there anyway
  ink(on) { layInk('ditch', on); }
  level = null; hold(y) { this.level = y; if (this.L) layLine('ditch', y); }
  // The chalk line on the wall, src/play/chalk.ts. Called when a ride has been left or while loading: a few words are painted into the picture that is there
  marked = null;
  chalk(m) { const L = this.L, gl = this.e.gl; this.marked = null; if (!m || !L) return; const y = Math.min(m.y, L.edge - 0.03), high = chalkSize(L.edge).high, above = y + high < L.edge; this.marked = { y: above ? y : y - high }; gl.bindTexture(gl.TEXTURE_2D, this.art); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, CHALK.from, gl.RGBA, gl.UNSIGNED_BYTE, chalkArt(m.who, m.y, above)); gl.generateMipmap(gl.TEXTURE_2D); }
  get track() { const L = this.L; return L.wide / 2 + SLOPE * L.edge + COPE + TRACK; }
  // Where the chimney of its engine is, for the ear; none without the train
  chimney(t) { const L = this.L; if (!L || !this.full) return null; const s = this.at(t) - BEHIND + 4.62, q = this.track, c = Math.cos(L.way), n = Math.sin(L.way); return [L.o[0] + c * s - n * L.side * q, L.edge + 0.50 + L.rise + 4.2, L.o[1] + n * s + c * L.side * q]; }
  // drawn with the land; the triangles
  solid(t, cam, vp) {
    this.tris = this.draws = 0; if (!this.G) return 0; const e = this.e, gl = e.gl, L = this.L, c = Math.cos(L.way), n = Math.sin(L.way), D = [c, n, -n * L.side, c * L.side], es = (cam.eye[0] - L.o[0]) * D[0] + (cam.eye[2] - L.o[1]) * D[1], S0 = ROUND * Math.round(es / ROUND), O = [L.o[0] + S0 * D[0], 0, L.o[1] + S0 * D[1], 0];
    const v = this.air.view(t, cam, vp), w = L.wide / 2, h = L.edge, tr = this.track, eng = this.at(t), s = eng - S0; if (v.air) { v.air = { ...v.air, haze: 1 / 9000 }; } const sunl = v.sunCol[1] * Math.max(v.sun[1], 0), salt = v.sky.map((q, i) => [0.50, 0.47, 0.42][i] * (q + sunl)); v.ground = salt; // what the white ground throws back up
    const top = w + SLOPE * h, rail = h + 0.50 + L.rise; for (const k in this.M) this.M[k].k = 0; this.put(this.train === 'steam' ? 'train' : this.train, s - BEHIND, rail, tr); if (this.train === 'steam') for (let i = 1; i < Math.min(this.needs, SHOWN + 1); i++) this.put('tail', s - BEHIND - PITCH * i, rail, tr); this.put('plough', s, 0, 0);
    const from = es - S0, near = { palm: 11, pole: 9, trestle: 13 }, row = (name, step, most, one) => { const m = Math.round(from / step); one(m); for (let j = 1; j * step < most; j++) { one(m + j); one(m - j); } }; // the nearest first: only those throw a shadow
    row('palm', PALMS, 330, i => {
      const j = ((i % grove.length) + grove.length) % grove.length, p = grove[j];
      this.put('palm', (i - j) * PALMS + p.s, h, -(top + COPE + p.inland), p.size, p.yaw, p.bend, p.height);
    });
    row('pole', POLES, 520, i => this.put('pole', i * POLES, h, tr + 4.6)); if (this.M.trestle) row('trestle', FEET, 400, i => this.put('trestle', i * FEET, h, tr));
    if (this.marked) row('chalk', CHALKS, 110, i => { const y = this.marked.y, q = w + SLOPE * y; this.put('chalk', i * CHALKS, y, q); this.put('chalk', i * CHALKS, y, -q, 1, Math.PI); }); /* on both walls: in a ride one sees the far one, after it the other */
    const all = ['train', 'diesel', 'electric', 'tail', 'plough', 'pole', 'palm', 'trestle', 'chalk'], use = P => { const u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform4fv(u.uO, O); gl.uniform4fv(u.uD, D); if (u.uC) gl.uniform4f(u.uC, top, tr, h, L.side); if (u.uHold) gl.uniform1f(u.uHold, this.level ?? 99); if (u.uSun) gl.uniform3fv(u.uSun, v.sun); if (u.uEye) { gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uSunCol, v.sunCol); gl.uniform3fv(u.uSky, v.sky); gl.uniform3fv(u.uGround, v.ground); gl.uniform1f(u.uExp, v.exposure); setAir(gl, u, v); } return u; }, tex = (u, T) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T); gl.uniform1i(u, 0); };
    for (const k in this.M) { const m = this.M[k]; if (m.k && k !== 'puff') { gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.d, 0, 8 * m.k); } }
    const draw = names => { for (const k of names) { const m = this.M[k]; if (!m?.k) continue; gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, m.k); this.tris += m.tris * m.k; this.draws++; } }, crank = (u, flat, y = 0) => { const R = 0.85; gl.uniform4f(u.uCrank, (eng / R) % (2 * Math.PI * 1260), R, 0.32, 0); gl.uniform4f(u.uFlat, flat, h + y, 0, 0); };
    gl.disable(gl.CULL_FACE); { const u = use(this.P.thing); tex(u.uArt, this.art); crank(u, 0); draw(all); }
    { const u = use(this.P.ground); tex(u.uSalt, this.salt); const k = Math.hypot(1, SLOPE), side = [0, SLOPE / k, -1 / k]; gl.uniform3f(u.uN, 0, side[1], side[2]); gl.uniform3f(u.uN, D[2] * side[2], side[1], D[3] * side[2]); gl.bindVertexArray(this.G.vao); gl.drawArrays(gl.TRIANGLES, 0, this.G.n); this.tris += this.G.n / 3; this.draws++; }
    { const u = use(this.P.shade), f = v.sky.map((q, i) => { const a = q * 0.8, b = a + v.sunCol[i] * v.sun[1]; return Math.pow(Math.min(1, a / b), 1 / 2.2) * 0.92; }); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.uniform3fv(u.uShade, f); crank(u, 1, 0.33); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(L.side > 0 ? gl.CCW : gl.CW); draw(['train', 'diesel', 'electric', 'tail', 'plough']); gl.disable(gl.CULL_FACE); gl.frontFace(gl.CCW); /* only what faces the sun, or two sheets of one shadow fight for the same place */ crank(u, 1, 0.05); for (const k of ['palm', 'pole', 'trestle']) if (this.M[k]) this.M[k].k = Math.min(this.M[k].k, near[k]); draw(['palm', 'pole', 'trestle']); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); }
    this.now = { eng, S0, use, tex, rail, tr }; gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindVertexArray(null); return this.tris;
  }
  steamed(t, cam, vp) { const n = this.now; if (this.G && n && this.full) { this.puffs(t, n.eng, n.S0, n.use, n.tex, cam, n.rail, n.tr); this.e.gl.bindVertexArray(null); } }
  // Every piece is worked out from the time alone, so a replay shows the same. They stand in lists made once: nothing new is made in a picture
  bow = [0,0,0];
  pieces = new Float64Array(8 * MOST); away = new Float64Array(MOST); order = Uint16Array.from({ length: MOST }, (_, i) => i);
  puffs(t, eng, S0, use, tex, cam, rail, tr) {
    const gl = this.e.gl, L = this.L, m = this.M.puff, turn = 2 * Math.PI * 0.85 / 4 / L.speed, two = turn < 0.1 ? 2 : 1, DT = turn * two, LAST = 8, A = this.pieces, c = Math.cos(L.way), v = Math.sin(L.way) * L.side, e = cam.eye, run = this.at(t) - this.at(t - 1); let n = 0; m.k = 0;
    const put = (s, y, q, size, thick, r, white, warm) => { if (n >= MOST) return; const o = 8 * n; A[o] = s; A[o + 1] = y; A[o + 2] = q; A[o + 3] = size; A[o + 4] = thick; A[o + 5] = r; A[o + 6] = white; A[o + 7] = warm; this.away[n++] = Math.hypot(L.o[0] + (s + S0) * c - q * v - e[0], y - e[1], L.o[1] + (s + S0) * v * L.side + q * c * L.side - e[2]); };
    if (this.train === 'steam') {
    // the first engine: a piece for every beat of steam, four to a turn of the driving wheels (R of crank()), as the sound has them, no two alike in a turn; over ten a second one for every two
    for (let i = Math.floor(t / DT); i > (t - LAST) / DT; i--) { const age = t - i * DT, a = age / LAST, was = this.at(i * DT), r = odd(i, 997), r2 = odd(i, 991, 7), carried = run * 0.55 * (1 - Math.exp(-age * 1.6)) / 1.6; put(was - BEHIND + 4.62 + carried - S0, rail + 4.15 + 5.2 * (1 - Math.exp(-age * 1.1)) + 0.55 * age + r, tr - 1.35 * age * (0.8 + 0.4 * r2) - 0.4 * age * age * 0.12, 0.42 + 2.9 * (1 - Math.exp(-age * 0.45)) + 0.35 * age * r, Math.min(1, age * 14) * (two > 1 ? 0.80 : 0.80 * [1.1, 0.9, 1.03, 0.84][i & 3]) * (1 - a) ** 1.4, r, 0.96, 0.9 * Math.exp(-age)); }
    for (let k = 1; k < Math.min(5, this.needs); k++) for (let i = Math.floor(t / 0.55); i > (t - LAST) / 0.55; i--) { const age = t - i * 0.55, r = odd(i + 13 * k, 997), r2 = odd(i + 7 * k, 991, 7), was = this.at(i * 0.55) + run * 0.34 * (1 - Math.exp(-age * 1.6)); put(was - BEHIND - PITCH * k + 4.62 - S0, rail + 4.4 + 5.6 * (1 - Math.exp(-age * 1.1)) + 0.6 * age + r, tr - 1.2 * age * (0.8 + 0.4 * r2), 0.6 + 3.4 * (1 - Math.exp(-age * 0.5)) + 0.4 * age * r, Math.min(1, age * 6) * 0.7 * (1 - age / LAST) ** 1.4, r, 0.96, 0.9); } // those behind, in fewer and larger pieces
    }
    const H = L.face, w = L.wide / 2, N = 38, life = 0.55 * Math.sqrt(H) + 0.2, st = life / N; for (let i = Math.floor(t / st); i > (t - life) / st; i--) { const age = t - i * st, a = age / life, r = odd(i, 983), r2 = odd(i, 977, 3), back = r2 * 0.30; put(this.at(i * st) + run * age * 0.55 - back * L.wide * 1.35 - S0, H * (0.25 + 0.55 * r) + Math.sqrt(H) * (2.2 + 1.8 * r2) * age - 4.9 * age * age, w - back * L.wide * 0.9 - H * 0.3 * r * age, H * (0.20 + 0.42 * a), 0.9 * Math.sin(Math.PI * Math.min(1, a + 0.08)), r, 0.98, 0.2); }
    // Follow the leading shoulder of the submerged foil. Mark the arm as
    // it meets the water, then throw spray out toward the centre of the canal.
    for (let i = 0; i < 44; i++) {
      const c = t * (1.3 + 0.8 * odd(i,97)) + i * 0.37, f = c - Math.floor(c), n = Math.floor(c);
      const r = odd(n + 31*i,991), r2 = odd(n + 17*i,983,5);
      const u = .46 + .49 * ((i + r2) / 44), p = foilAt(L,u,this.bow);
      const spray = Math.sin(Math.PI * (u - .4)/.6), up = (.2 + .8*r) * f * (1-f) * 1.9;
      put(this.at(t) + p[0] - S0 - f * (.3 + r2)*H, H * (up*spray - .03), p[2] - .54*H*f*(.3+r),
        H*(.055 + .16*f), .92*Math.sin(Math.PI*Math.min(1,f+.15)), r, .98, .2);
    }
    // the farthest first. The order of the picture before is nearly right, so few change places
    const O = this.order, D = this.away; for (let i = n; i < MOST; i++) D[i] = -1; for (let i = 1; i < MOST; i++) { const o = O[i], d = D[o]; let j = i - 1; for (; j >= 0 && D[O[j]] < d; j--) O[j + 1] = O[j]; O[j + 1] = o; } for (let i = 0; i < n; i++) for (let k = 0, o = 8 * O[i]; k < 8; k++) m.d[8 * i + k] = A[o + k]; m.k = n;
    const u = use(this.P.puff), f = [0, 1, 2].map(i => cam.target[i] - cam.eye[i]), l = Math.hypot(f[0], f[2]) || 1, R = [-f[2] / l, 0, f[0] / l], F = f.map(x => x / Math.hypot(...f)), U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]]; gl.uniform3fv(u.uRight, R); gl.uniform3fv(u.uUp, U); tex(u.uSalt, this.salt);
    gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.d, 0, 8 * m.k); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m.k); gl.depthMask(true); gl.disable(gl.BLEND); this.draws++; this.tris += 2 * m.k;
  }
  dispose() { const gl = this.e.gl; for (const k in this.M) this.drop(this.M[k]); this.M = {}; for (const P of Object.values(this.P || {})) gl.deleteProgram(P.p); gl.deleteTexture(this.salt); gl.deleteTexture(this.art); if (this.G) { gl.deleteVertexArray(this.G.vao); gl.deleteBuffer(this.G.buf); } this.G = null; }
}
const odd = (i, n, k = 1) => { const j = ((i % n) + n) % n, x = Math.sin(j * 127.1 * k + 11.7) * 43758.5453; return x - Math.floor(x); };
// A few groups and a few solitary trees, then the same again after ROUND metres. The origin can shift in either direction without a tree moving.
export const grove = [
  [1, 2.2], [7, 5.8], [24, 9.4], [67, 2.6], [72, 6.9], [78, 2.1],
  [119, 4.2], [144, 10.3], [151, 4.7], [188, 2.3], [208, 8.6],
  [255, 4.4], [260, 1.8], [268, 9.1], [311, 2.9], [333, 7.2], [338, 3.1]
].map(([s, inland], i) => ({
  s, inland, size: 0.84 + 0.43 * odd(i, 17), yaw: 2 * Math.PI * odd(i, 17, 5),
  bend: 2.3 * odd(i, 17, 9) - 0.95, height: 0.76 + 0.84 * odd(i, 17, 3)
}));
// Dried salt, 11 m of it that fit on to themselves: r the ridges between its plates, g fine grain, b a shade for each plate, a soft lumps
function saltTexture(gl) { const N = 256, G = 9, d = new Uint8Array(N * N * 4), at = (i, j, k) => odd(((i % G) + G) % G + G * (((j % G) + G) % G), G * G, k), soft = (x, y, n, k) => { const X = x * n / N, Y = y * n / N, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, q = (a, b) => odd(((i + a) % n) + n * ((j + b) % n), n * n, k), u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = (x + 7 * soft(x, y, 16, 3)) * G / N, Y = (y + 7 * soft(x, y, 16, 5)) * G / N, i = Math.floor(X), j = Math.floor(Y); let a = 9, b = 9, id = 0; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const e = Math.hypot(i + p + 0.15 + 0.7 * at(i + p, j + q, 1) - X, j + q + 0.15 + 0.7 * at(i + p, j + q, 2) - Y); if (e < a) { b = a; a = e; id = at(i + p, j + q, 3); } else if (e < b) b = e; } const o = 4 * (y * N + x), l = 0.5 * soft(x, y, 8, 1) + 0.3 * soft(x, y, 16, 2) + 0.2 * soft(x, y, 32, 4); d[o] = 255 * Math.max(0, 1 - (b - a) / 0.09); d[o + 1] = 255 * (0.5 * soft(x, y, 64, 1) + 0.5 * soft(x, y, 128, 2)); d[o + 2] = 255 * id; d[o + 3] = 255 * l; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; }
