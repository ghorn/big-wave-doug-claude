// The plume: a bank of spray that the wind of the wave's own speed tears off a feathering crest and leaves hanging behind it, seconds before the lip falls and until the wave has broken. docs/NAZARE.md
// A few sheets per wave, nested. Across: places along the crest. Upwards: water by the time since it left the crest. Each point is where such water would be now, thrown up with the crest and slowed by the air, and
// the pattern belongs to place and moment of launch, so it streams off the crest as the spray does. No state: a pure function of time. Settings per break (src/breaks.js, plume): size, a multiplier for height and thickness.
import { SURFACE, NOISE, TONE } from './shaders.js'; import { LM } from './layout.js'; import { offshore } from './veil.glsl.js';
export const PLUME = { NZ: 150, NA: 9, SHEETS: { high: 5, medium: 4, low: 3 }, FROM: -2.6, TO: 2.6 }; // FROM the lip's start and TO the landing, in units of the wave's clock, spray leaves the crest
export const PLUME_VS = `#version 300 es
${SURFACE}
${NOISE}
layout(location=0) in vec2 aQ;uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uPl;uniform vec2 uZ; // wind on the water towards the shore m/s, size, sheet 0 to 1, kind of wave that only caps
out vec4 vA;out vec3 vD;
void main(){vec4 w=uW[1],v=uV[1];float L=w.y,sp=sqrt(9.81*L),z=mix(uZ.x,uZ.y,aQ.x),q=aQ.y*(.35+.65*aQ.y),age=q*(.8+.6*uPl.z)*sqrt(L/10.);gl_Position=vec4(2,2,2,1);vA=vec4(0);vD=vec3(0);
 J j=clockLite(1,z);float te=j.tau-age/w.z,s=z/L+v.y*7.,big=vn2(vec2(s*.55+uPl.z*3.,te*.45+v.y)),n=vn2(vec2(s*1.7+uPl.z*5.,te*1.5));
 float last=min(v.z+${f1(PLUME.TO)},uKind[1].z<2.?uKind[1].z+.4:99.),on=ss(${f1(PLUME.FROM)},-.9,te+.7*(big-.5))*(1.-ss(last-1.2,last,te))*(1.-ss(.1,.5,j.open))*ss(.05,.3,abs(j.amp));on*=mix(1.,ss(.0,.35,q),ss(v.z+.2,v.z+1.2,te))*(1.-.45*ss(v.z+.4,v.z+1.6,te)); // once the lip has landed the bank has no root left: it hangs behind the lumps and hides none
 if(on<=.002)return;
 float grown=mix(.22,1.,ss(${f1(PLUME.FROM)},.9,te)),row=rowOf(clamp(te,-3.,v.z+2.),v.z),xm=atlas0(META,row,j.m).x;vec4 a=mix(atlas0(${LM.crest},row,j.m),atlas0(${LM.tip - 10},row,j.m),(.55-.5*uPl.z)*ss(-.6,.2,te)*(1.-ss(.3,.8,te))); // from the crest again once the lip hangs low: what leaves that is left behind by the wave and would blow through the tube
 vec3 p=vec3(j.xr+j.shift+L*(xm+a.x),L*j.amp*(a.y-.012),z),v0=vec3(mix(.95,.55,uPl.z)*sp,(.20+.78*uPl.z)*mix(.55,1.35,big)*mix(.75,1.22,n)*grown*uPl.y*sp,0.),vt=vec3(uPl.x*.85,-.9,0.); // the sheets furthest back rise highest
 float k=1.6/sqrt(L/10.),e=(1.-exp(-k*age))/k;p+=vt*age+(v0-vt)*e; // slowed by the air until it moves with the wind
 vA=vec4(s,te,q,on*min(1.,uPl.y)*mix(.45,1.,grown)*ss(.05*L,.6*L,distance(p,uEye)));vD=p-uEye;gl_Position=uVP*vec4(p,1);}`;
function f1(x) { return x.toFixed(2); }
export const PLUME_FS = `#version 300 es
precision highp float;in vec4 vA;in vec3 vD;out vec4 o;uniform sampler2D uFoam;uniform vec3 uSun,uSunCol,uZen,uHor;uniform float uExp;
${TONE}
void main(){if(vA.w<.004)discard;vec4 m=texture(uFoam,vec2(vA.x*.075+vA.z*.02,vA.y*.05+.2)),n=texture(uFoam,vec2(vA.x*.31,vA.y*.045-vA.z*.03+.6)); // smooth banks, and wisps drawn out along the way up
 float d=m.b*.55+m.a*.5+n.a*.35,turn=abs(dot(normalize(cross(dFdx(vD),dFdy(vD))),normalize(vD))); // a sheet seen on its edge fades, or its folds show as lines
 float a=vA.w*mix(.15,1.,smoothstep(.0,.4,turn))*smoothstep(0.,.04,vA.z)*smoothstep(vA.z*.95-.12,vA.z*.95+.42,d)*(1.-vA.z*vA.z);if(a<.004)discard;a=min(a,.93);
 float back=pow(max(dot(normalize(vD),uSun),0.),4.);vec3 c=mix(uHor,uZen,.35)*mix(.5,.8,vA.z)+uSunCol*(.13+.32*vA.z+.45*back+.5*(d-.55));o=vec4(tone(c)*a,a);}`;
// Draws the plume of every wave in list whose crest is throwing some. Returns the triangles.
export function drawPlume(e, list, t, vp, cam) {
  const F = e.field, P0 = F.def.plume; if (!P0) return 0; const gl = e.gl, { NZ, NA, SHEETS, FROM, TO } = PLUME, kn = offshore(F) * 0.514, away = C => C + kn; // spray is left behind by the wave's own speed, more with wind against it
  const size = P0.size * Math.min(1.2, Math.max(0, away(F.C) / (F.C + 5))), o = {}, hot = list.filter(w => { if (size < 0.05) return false; for (let c = -8; c <= 8; c++) { F.clock(w, w.zp + w.reach * c / 8, t, o); if (o.tau > FROM - 0.4 && o.tau < w.td + TO + 1.6 && o.open < 0.5) return true; } return false; }); if (!hot.length) return 0;
  const P = e.programs.plume ||= e.program(PLUME_VS, PLUME_FS, ['aQ']); if (!e.plumeVao) { const V = [], I = []; for (let a = 0; a <= NA; a++) for (let i = 0; i <= NZ; i++) V.push(i / NZ, a / NA); for (let a = 0; a < NA; a++) for (let i = 0; i < NZ; i++) { const k = a * (NZ + 1) + i; I.push(k, k + 1, k + NZ + 1, k + 1, k + NZ + 2, k + NZ + 1); } e.plumeVao = e.vao([[0, new Float32Array(V), 2]], new Uint32Array(I)); }
  gl.useProgram(P.p); const u = P.u; e.bind(P, [['uA0', e.tex.a0, 1], ['uFoam', e.tex.foam]]); e.breakUniforms(u, t); gl.uniform3fv(u.uSun, e.L.sun); gl.uniform3fv(u.uSunCol, e.L.sunCol); gl.uniform3fv(u.uZen, e.L.zen); gl.uniform3fv(u.uHor, e.L.hor); gl.uniform1f(u.uExp, e.exposure); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye);
  const n = SHEETS[e.q.name] || 4; gl.bindVertexArray(e.plumeVao); for (const w of hot) { e.waveUniforms(u, w, t); gl.uniform2f(u.uZ, w.zp - 1.05 * w.reach, w.zp + 1.05 * w.reach); for (let k = n - 1; k >= 0; k--) { gl.uniform4f(u.uPl, -kn, size, n > 1 ? k / (n - 1) : 0.6, 0); gl.drawElements(gl.TRIANGLES, NZ * NA * 6, gl.UNSIGNED_INT, 0); } }
  return hot.length * n * NZ * NA * 2;
}
