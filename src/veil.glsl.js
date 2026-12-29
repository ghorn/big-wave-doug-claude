// The veil: fine spray the offshore wind lifts off the whole feathering crest and blows back over the wave (docs/SPIT.md). A break with a plume has that instead. One or two sheets per wave: across, places along the crest; upwards, water by the
// time since it left. Every point is worked out from the break clock at its launch, as for the rest of the spray. No offshore wind, no veil.
import { SURFACE, NOISE, TONE } from './shaders.js'; import { LM } from './layout.js'; import { windOver } from './spit.js';
export const VEIL = { NZ: 112, NA: 8, CALM: 2, FULL: 13 }; // knots of offshore wind at which it starts and is complete (by eye)
export const offshore = F => F.air ? F.air.off : -F.s.wind * Math.cos((F.s.windDir ?? 180) * Math.PI / 180);
export const veilOf = F => Math.min(1, Math.max(0, (offshore(F) - VEIL.CALM) / (VEIL.FULL - VEIL.CALM))) ** 0.7; // 0 to 1
export const VEIL_VS = `#version 300 es
${SURFACE}
${NOISE}
layout(location=0) in vec2 aQ;uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uVl;uniform vec2 uZ; // m/s of offshore wind, strength, sheet, m/s of wind along the shore
out vec4 vA;out vec3 vD,vN;
void main(){vec4 w=uW[1],v=uV[1];float L=w.y,sp=sqrt(9.81*L),z=mix(uZ.x,uZ.y,aQ.x),q=.6*aQ.y*(.45+.55*aQ.y),life=1.5*sqrt(L/10.),age=q*life;
 J j=clockLite(1,z);float dz=(uZ.y-uZ.x)/${VEIL.NZ}.;J ja=clockLite(1,z-dz),jb=clockLite(1,z+dz);float t0=ja.tau,t1=jb.tau,jump=max(abs(t0-j.tau),abs(t1-j.tau)),now=.25*(t0+2.*j.tau+t1),te=now-age/w.z,n=vn2(vec2(z*1.1/L+uVl.z*9.,te*1.3+v.y)); // no finer than the mesh; the wisps are in the texture. jump: where two places let go at very different times the sheet between them would be a long thin triangle with straight sides
 float land=v.z,raw=te,on=(1.-ss(.2,.6,jump))*(1.-ss(.2,.42,j.open))*ss(.05,.3,abs(j.amp))*(1.-ss(.4,.6,q))*ss(-1.2,-.2,raw)*(1.-ss(land+.4,land+2.2,raw)); // further up the texture leaves nothing to see
 age*=ss(0.,.03,on);te=now-age/w.z; // where nothing leaves the crest the sheet shrinks to a line on it and costs no pixels
 te=clamp(te,-3.,v.z+3.);float row=rowOf(te,v.z);vec4 a=mix(atlas0(CRESTV,row,j.m),atlas0(TIPV,row,j.m),.8*ss(-.6,.5,te)*(1.-ss(.35,.8,te/v.z))*(1.-.6*uVl.z));float xm=blendXY(META,row,j.m).x;
 vec3 p=vec3(j.xr+L*(xm+a.x),L*j.amp*a.y,z),v0=vec3(.28*sp,(.34+.42*n)*sp*mix(.8,1.2,uVl.y),0.),vt=vec3(-uVl.x*.85,-.5,uVl.w*.85);
 float k=1.6/sqrt(L/10.),e=(1.-exp(-k*age))/k;p+=vt*age+(v0-vt)*e;vec3 d=p-uEye;float far=length(d),end=min(aQ.x,1.-aQ.x)*(uZ.y-uZ.x)/L;float up=(vn2(vec2((z+.1*L)*1.1/L+uVl.z*9.,te*1.3+v.y))-n)/(.1*L)*.42*sp*mix(.8,1.2,uVl.y)*e;vN=cross(vec3((jb.xr-ja.xr)/(2.*dz),up,1),vt+(v0-vt)*exp(-k*age)); // vN: which way the sheet faces, smooth from place to place: along the crest, which runs aslant and lifts more in one place than in the next, and up. Slowed by the air until it moves with the wind
 vA=vec4(z/L+v.y*7.,raw,q,on*uVl.y*mix(.5,1.,n)*ss(.1*L,1.2*L,far)*(1.-.85*ss(.12,.6,-d.y/far))*ss(.1+n,1.+2.*n,end));vD=d;gl_Position=uVP*vec4(p,1);}`.replace('CRESTV', LM.crest).replace('TIPV', LM.tip - 10);
export const VEIL_FS = `#version 300 es
precision highp float;in vec4 vA;in vec3 vD,vN;out vec4 o;uniform sampler2D uFoam;uniform vec3 uSun,uSunCol,uZen,uHor;uniform float uExp;
${TONE}
void main(){float turn=abs(dot(normalize(vN),normalize(vD)));if(vA.w<.004||turn<.3)discard;vec4 n=texture(uFoam,vec2(vA.x*.47,vA.y*.05-vA.z*.05),1.5),m=texture(uFoam,vec2(vA.x*.12+.4,vA.y*.04+.2),1.); // wisps: fine along the crest, drawn out along the way up. turn: a sheet seen on its edge fades, or its folds show as lines. Looked down upon, near the eye and at its two ends it thins to nothing: it has no edge there, and would hang over the back like a pane
 float d=n.a*.95+m.b*.55+m.a*.25-.62-.55*vA.z*(1.4-m.b),a=smoothstep(.3,1.,turn)*vA.w*smoothstep(.02,.7,d)*smoothstep(0.,.05,vA.z)*(1.-vA.z)*1.35;if(a<.004)discard;
 float back=pow(max(dot(normalize(vD),uSun),0.),4.);vec3 c=mix(uHor,uZen,.35)*.86+uSunCol*(.42+.5*back+.2*n.a);o=vec4(tone(c)*a,a);}`;
export function drawVeil(e, waves, t, vp, cam) {
  const F = e.field; if (F.def.plume || F.def.veil && e.rows) return 0; /* Nazare has its plume instead, src/plume.js, Pipeline its mist, src/spindrift.js */ const off = offshore(F), str = veilOf(F); if (str <= 0) return 0; const gl = e.gl, { NZ, NA } = VEIL, o = {};
  const list = waves.filter(w => { if (w.limit < 0) return false; for (let c = -8; c <= 8; c++) { F.when(w, w.zp + w.reach * c / 8, t, o); if (o.tau > -1.4 && o.tau < (o.td ?? w.td) + 3.7) return true; } return false; }); if (!list.length) return 0;
  const P = e.programs.veil; if (!e.veilVao) { e.veilVao = gl.createVertexArray(); gl.bindVertexArray(e.veilVao); const V = [], I = []; for (let a = 0; a <= NA; a++) for (let i = 0; i <= NZ; i++) V.push(i / NZ, a / NA); for (let a = 0; a < NA; a++) for (let i = 0; i < NZ; i++) { const k = a * (NZ + 1) + i; I.push(k, k + 1, k + NZ + 1, k + 1, k + NZ + 2, k + NZ + 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); }
  gl.useProgram(P.p); const u = P.u; e.bind(P, [['uA0', e.tex.a0, 1], ['uFoam', e.tex.foam]]); e.breakUniforms(u, t); gl.uniform3fv(u.uSun, e.L.sun); gl.uniform3fv(u.uSunCol, e.lit.sunCol); gl.uniform3fv(u.uZen, e.L.air.zen); gl.uniform3fv(u.uHor, e.L.air.hor); gl.uniform1f(u.uExp, e.exposure); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); gl.bindVertexArray(e.veilVao);
  const sheets = e.q.spray < 5000 ? 1 : 2; for (const w of list) { e.waveUniforms(u, w, t); gl.uniform2f(u.uZ, w.zp - 1.05 * w.reach, w.zp + 1.05 * w.reach); for (let k = 0; k < sheets; k++) { gl.uniform4f(u.uVl, off * 0.514, str, k, windOver(F).w); gl.drawElements(gl.TRIANGLES, NZ * NA * 6, gl.UNSIGNED_SHORT, 0); } } return list.length * sheets * NZ * NA * 2;
}
