// The veil: fine spray the offshore wind lifts off the whole feathering crest and blows back over the wave (docs/SPIT.md). A break with a plume has that instead. A row of strands per wave: each leaves its own
// place on the crest and holds the water by the time since it left. A strand always turns its flat side to the eye and ends at a height of its own: one sheet over the whole crest, seen along it, was a thin clear arc. Every point is worked out from the break clock at its launch, as for the rest of the spray. No offshore wind, no veil.
// Where the lip of a break with a plume of its own (Nazare) comes down, the same mesh is the dust of the avalanche: soft puffs thrown up from the foot where the wall lands, again and again, which grow, are slowed by the air, drift with the wind and thin away.
import { SURFACE, NOISE, TONE } from './shaders.js'; import { LM } from './layout.js'; import { windOver } from './spit.js';
export const VEIL = { N: 84, DUST: 72, NA: 7, CALM: 2, FULL: 13 }; // knots of offshore wind at which it starts and is complete (by eye)
export const offshore = F => F.air ? F.air.off : -F.s.wind * Math.cos((F.s.windDir ?? 180) * Math.PI / 180);
export const veilOf = F => Math.min(1, Math.max(0, (offshore(F) - VEIL.CALM) / (VEIL.FULL - VEIL.CALM))) ** 0.7; // 0 to 1
export const VEIL_VS = `#version 300 es
${SURFACE}
${NOISE}
layout(location=0) in vec2 aQ;uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uVl;uniform vec2 uZ; // m/s of offshore wind, strength, row (2: the dust at the foot), m/s of wind along the shore
out vec4 vA;out vec3 vD;out vec3 vS;
void main(){vec4 w=uW[1],v=uV[1];float L=w.y,sp=sqrt(9.81*L),i=floor(aQ.x),side=(aQ.x-i)*4.-1.;vec4 h=fract(sin((i+uVl.z*71.+v.y*13.)*vec4(12.99,78.23,39.35,94.67))*437.58);
 float at=(i+h.x)/(uVl.z>1.5?${VEIL.DUST}.:${VEIL.N}.),z=mix(uZ.x,uZ.y,at);J j=clockLite(1,z);
 if(uVl.z>1.5){float P=mix(.9,1.5,h.y),m=floor(j.tau/P+h.w),te=(m-h.w)*P,end=te+P;te=max(te,v.z);h=fract(h*7.31+m*vec4(.618,.414,.732,.236));gl_Position=vec4(2,2,2,1);vA=vec4(0);vD=vec3(0,1,0);vS=vec3(0);
  float q=(j.tau-te)/(end-te),age=(j.tau-te)*w.z,on=(1.-ss(.25,.7,j.open))*ss(.05,.3,abs(j.amp))*(1.-ss(v.z+2.5,v.z+4.5,te));if(end<v.z+.4||q<0.||on<.01||uKind[1].z<2.)return;
  float row=rowOf(min(j.tau,v.z+5.),v.z),k=1.4/sqrt(L/10.),e=(1.-exp(-k*age))/k,up=aQ.y*2.-1.;vec4 a=atlas0(156+int(9.*h.x),row,j.m);vec3 p=vec3(j.xr+L*(blendXY(META,row,j.m).x+a.x+.10),L*j.amp*a.y,z),vt=vec3(-uVl.x*.85,-.4,uVl.w*.85);p+=vec3(vt.x*.5,vt.yz)*age+(vec3(mix(.1,.4,h.x)*sp,mix(.3,.85,h.y)*sp,(h.z-.5)*.4*sp)-vec3(vt.x*.5,vt.yz))*e; // the wall pushes its own air ahead of it: the dust goes with the foot, and only leans back with the wind as it rises
  vec3 d=p-uEye;float far=length(d),r=L*mix(.08,.18,h.z)*(.5+1.3*sqrt(q));vec3 x=normalize(cross(d,vec3(0,1,0))),y=cross(x,d/far);p+=(x*side*1.25+y*up)*r;float dry=ss(-.02*L,.10*L,p.y);p-=d*min(.3,.5*L/far); // dry: it stands on the water, not in it
  vS=vec3(side,h.w*9.,1.);vA=vec4(up,te,q,on*ss(0.,.12,q)*(1.-q)*dry*ss(.3*L,1.2*L,far));vD=d;gl_Position=uVP*vec4(p,1);return;}
 float gust=vn2(vec2(z*.9/L+uVl.z*5.,j.tau*.9+v.y)),life=1.5*sqrt(L/10.),q=.62*mix(.3,1.,h.y)*mix(.6,1.15,gust)*aQ.y*(.45+.55*aQ.y),age=q*life,te=j.tau-age/w.z,n=vn2(vec2(z*1.1/L+uVl.z*9.,te*1.3+v.y)); // h: a strand's own numbers. gust: they rise and sink in groups
 float land=v.z,raw=te,on=(1.-ss(.2,.42,j.open))*ss(.05,.3,abs(j.amp))*ss(-1.2,-.2,raw)*(1.-ss(land+.4,land+2.2,raw))*ss(.2,.55,gust);
 te=clamp(te,-3.,v.z+3.);float row=rowOf(te,v.z);vec4 a=mix(atlas0(CRESTV,row,j.m),atlas0(TIPV,row,j.m),.8*ss(-.6,.5,te)*(1.-ss(.35,.8,te/v.z))*(1.-.6*uVl.z));float xm=blendXY(META,row,j.m).x;
 vec3 p=vec3(j.xr+L*(xm+a.x),L*j.amp*a.y,z),v0=vec3(.28*sp,(.42+.46*n)*sp*mix(.8,1.2,uVl.y),0.),vt=vec3(-uVl.x*.85,-.5,uVl.w*.85);
 float k=1.6/sqrt(L/10.),e=(1.-exp(-k*age))/k;p+=vt*age+(v0-vt)*e;vec3 d=p-uEye;float far=length(d),end=min(at,1.-at)*(uZ.y-uZ.x)/L; // slowed by the air until it moves with the wind
 vec3 way=normalize(vt+(v0-vt)*exp(-k*age)),c=cross(way,d/far);float flat_=length(c);p+=c/max(flat_,.05)*side*L*mix(.06,.13,h.z)*(.7+1.5*aQ.y+2.2*aQ.y*aQ.y)*step(.001,on); // across the way it flies, as the eye sees it
 vS=vec3(side,h.w*9.,0.);vA=vec4(aQ.y,raw,q,on*uVl.y*mix(.5,1.,n)*ss(.1,.5,flat_)*ss(.1*L,1.2*L,far)*(1.-.85*ss(.12,.6,-d.y/far))*ss(.1+n,1.+2.*n,end));vD=d;gl_Position=uVP*vec4(p,1);}`.replace('CRESTV', LM.crest).replace('TIPV', LM.tip - 10);
export const VEIL_FS = `#version 300 es
precision highp float;in vec4 vA;in vec3 vD;in vec3 vS;out vec4 o;uniform sampler2D uFoam;uniform vec3 uSun,uSunCol,uZen,uHor;uniform float uExp;
${TONE}
void main(){if(vA.w<.004)discard;
 if(vS.z>.5){vec2 g=vec2(vS.x,vA.x);float r2=dot(g,g);if(r2>1.)discard;vec2 b=g*.055*(1.+vA.z)+vec2(vS.y,vS.y*2.7+vA.z*.03);vec4 m=texture(uFoam,b),n=texture(uFoam,b*2.7+.3);float d=m.b*.75+n.b*.35+n.a*.2-.5,a=vA.w*(1.-r2)*smoothstep(-.12-.1*(1.-r2),.38,d-.22*vA.z)*1.2-.02;if(a<=0.)discard;a=min(a,.6); // dust: lumps that dissolve from the rim
  vec3 c=mix(uHor,uZen,.3)*(.92+.12*g.y)+uSunCol*(.34+.16*g.y+.35*(d-.1)+.4*pow(max(dot(normalize(vD),uSun),0.),4.));o=vec4(tone(max(c,.05))*a,a);return;}
 vec4 n=texture(uFoam,vec2(vS.y+vS.x*.17,vA.y*.34-vA.z*.12)),m=texture(uFoam,vec2(vS.y*1.7+vS.x*.21,vA.y*.62-vA.z*.55+.2)); // wisps, drawn out along the way up. What left the crest together stays together, in handfuls: nearly even along its way, one strand by itself was a thin clear arc in the sky
 float d=n.a*.70+m.b*.75+m.a*.30-.55-.62*vA.x*(1.4-m.b),a=.62*vA.w*smoothstep(.05,.75,d)*smoothstep(0.,.12,vA.x)*(1.-vA.x)*pow(1.-vS.x*vS.x,1.5)*1.6-.015;if(a<=0.)discard;a=min(a,.6); // thin at its sides, torn at its end
 float back=pow(max(dot(normalize(vD),uSun),0.),4.);vec3 c=mix(uHor,uZen,.35)*.86+uSunCol*(.42+.5*back+.2*n.a);o=vec4(tone(c)*a,a);}`;
// dust: only that at the foot, which lies over the heads and so is drawn after them.
export function drawVeil(e, waves, t, vp, cam, dust = false) {
  const F = e.field; const foot = !!F.def.plume && !F.def.plume.dense; if (dust !== foot || !foot && (F.def.plume || F.def.veil && e.rows)) return 0; /* Nazare has its plume instead, src/plume.js, and only the dust at its foot from here, Pipeline its mist, src/spindrift.js */ const off = offshore(F), str = foot ? 1 : veilOf(F); if (str <= 0) return 0; const gl = e.gl, { DUST, NA } = VEIL, N = foot ? DUST : VEIL.N, o = {};
  const list = waves.filter(w => { if (w.limit < 0) return false; for (let c = -8; c <= 8; c++) { F.when(w, w.zp + w.reach * c / 8, t, o); if (o.tau > -1.4 && o.tau < (o.td ?? w.td) + (foot ? 6 : 3.7)) return true; } return false; }); if (!list.length) return 0;
  const P = e.programs.veil; if (!e.veilVao) { e.veilVao = gl.createVertexArray(); gl.bindVertexArray(e.veilVao); const V = [], I = []; for (let i = 0; i < Math.max(DUST, VEIL.N); i++) for (let a = 0; a <= NA; a++) { const k = V.length / 2; V.push(i, a / NA, i + 0.5, a / NA); if (a < NA) I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); }
  gl.useProgram(P.p); const u = P.u; e.bind(P, [['uA0', e.tex.a0, 1], ['uFoam', e.tex.foam]]); e.breakUniforms(u, t); gl.uniform3fv(u.uSun, e.L.sun); gl.uniform3fv(u.uSunCol, e.lit.sunCol); gl.uniform3fv(u.uZen, e.L.air.zen); gl.uniform3fv(u.uHor, e.L.air.hor); gl.uniform1f(u.uExp, e.exposure); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); gl.bindVertexArray(e.veilVao);
  for (const w of list) { e.waveUniforms(u, w, t); gl.uniform2f(u.uZ, w.zp - 1.05 * w.reach, w.zp + 1.05 * w.reach); gl.uniform4f(u.uVl, off * 0.514, str, foot ? 2 : 0, windOver(F).w); gl.drawElements(gl.TRIANGLES, N * NA * 6, gl.UNSIGNED_SHORT, 0); } return list.length * N * NA * 2;
}
