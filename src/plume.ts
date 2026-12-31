// The plume: a bank of spray that the wind of the wave's own speed tears off a feathering crest and leaves hanging behind it, seconds before the lip falls and until the wave has broken. docs/NAZARE.md
// A few sheets per wave, nested. Across: places along the crest. Upwards: water by the time since it left the crest. Each point is where such water would be now, thrown up with the crest and slowed by the air, and
// the pattern belongs to place and moment of launch, so it streams off the crest as the spray does. No state: a pure function of time. Settings per break (src/breaks.js, plume): size, a multiplier for height and thickness.
import { SURFACE, NOISE, TONE } from './shaders.js'; import { LM } from './layout.js'; import { offshore, veilOf } from './veil.glsl.js';
import type { BreakGpu, Camera, Gpu } from './draw.js';
import type { Joint, Wave } from './field.js';
export const PLUME = { NZ: 150, NA: 9, SHEETS: { high: 4, medium: 3, low: 3 } as Record<string, number>, END: 0.9, FROM: -2.6, TO: 2.6, TAIL: 5.5, USUAL: 5, MOST: 2.2 }; // FROM the lip's start and TO the landing, in units of the wave's clock, spray leaves the crest; until TAIL after the landing a low thin drift still blows off the top of the roll; the dust at the foot has taken over by then (src/veil.glsl.js). USUAL: m/s of offshore wind the thickness was set at. MOST: no thicker than this times that
export const PLUME_VS = `#version 300 es
${SURFACE}
${NOISE}
layout(location=0) in vec2 aQ;uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uPl;uniform vec2 uZ;uniform float uFine; // uFine: above 1 on an ordinary wave: its streaks are that much finer, and no drift is left once the lip has landed | wind on the water towards the shore m/s, size, sheet 0 to 1, spray in each sheet: fewer sheets carry more, and more is torn off in more wind
out vec4 vA;out vec3 vD,vN;flat out float vL;out vec3 vT;
vec3 sheet(float z,float q,out vec4 A){vec4 w=uW[1],v=uV[1];float L=w.y,sp=sqrt(9.81*L),age=q*(.8+.6*uPl.z)*sqrt(L/10.);
 // tb: the clock without fingers. How much spray leaves the crest goes by that, or each finger would throw a bank of its own with straight sides.
 J j=clockLite(1,z);float te=j.tau-age/w.z,tb=te+j.lag,s=z/L+v.y*7.,big=vn2(vec2(s*.8+uPl.z*3.,tb*.45+v.y)),n=vn2(vec2(s*2.6+uPl.z*5.,tb*1.5));
 float last=min(v.z+${f1(PLUME.TO)},uKind[1].z<2.?uKind[1].z+.4:99.),on=ss(${f1(PLUME.FROM)},-.6,tb+1.1*(big-.5)+.5*(n-.5))*(1.-ss(last-1.4,last,tb))*(1.-ss(.1,.5,j.open))*ss(.05,.3,abs(j.amp));on*=mix(1.,ss(.0,.35,q),ss(v.z+.2,v.z+1.2,te))*(1.-.45*ss(v.z+.4,v.z+1.6,tb));float low=uFine>1.?0.:ss(v.z+.1,v.z+1.5,tb)*step(1.99,uKind[1].z)*ss(L,2.5*L,length(vec2(j.xr+j.shift,z)-uEye.xz));on=max(on,1.6*low*(1.-ss(v.z+${f1(PLUME.TAIL - 3)},v.z+${f1(PLUME.TAIL)},tb))*(.35+big)*(1.-ss(.1,.5,j.open))*ss(.05,.3,abs(j.amp))); // once the lip has landed the bank has no root left: it hangs behind the lumps and hides none
 age*=ss(.01,.07,on); // where nothing leaves the crest the sheet shrinks to a line on it, so it has no cut edge and costs no pixels
 float grown=mix(.16,1.,ss(${f1(PLUME.FROM)},1.3,tb)),row=rowOf(clamp(te,-3.,v.z+${f1(PLUME.TAIL)}),v.z),xm=atlas0(META,row,j.m).x;vec4 a=mix(atlas0(${LM.crest},row,j.m),atlas0(${LM.tip - 10},row,j.m),(.55-.5*uPl.z)*ss(-.6,.2,te)*(1.-ss(.3,.8,te))); // from the crest again once the lip hangs low: what leaves that is left behind by the wave and would blow through the tube
 vec3 p=vec3(j.xr+j.shift+L*(xm+a.x+.30*low*(1.-uPl.z)),L*j.amp*(a.y-.012)+.24*L*low*ss(0.,.3,q),z),v0=vec3(mix(.95,.60,uPl.z)*sp,(.18+.70*uPl.z)*mix(.6,1.4,big)*mix(.7,1.3,n)*grown*mix(1.,1.15,low)*uPl.y*sp,0.),vt=vec3(uPl.x*.85,-.9,0.); // the sheets furthest back rise highest
 float k=1.6/sqrt(L/10.),e=(1.-exp(-k*age))/k;p+=vt*age+(v0-vt)*e; // slowed by the air until it moves with the wind
 A=vec4((s+uPl.z*2.3)*uFine,tb,q,on*mix(.5,1.,grown)*uPl.w*ss(.05*L,.6*L,distance(p,uEye)));return p;}
// vN: which way the sheet faces, from two places beside this one: along the crest and up. Where it arches over it is seen on its edge, and there it must fade.
void main(){float z=mix(uZ.x,uZ.y,aQ.x),q=${f1(PLUME.END)}*aQ.y*(.35+.65*aQ.y);vec4 A;vN=vec3(0,1,0);vec3 p=sheet(z,q,vA);if(vA.w>.003){float h=.05*uW[1].y;vec3 r=sheet(z+h,q,A),u=sheet(z,q+.02,A);vN=normalize(cross((r-p)/h,(u-p)*4.)+1e-6);}vD=p-uEye;
 float late=ss(uV[1].z-.3,uV[1].z+.6,vA.y);vT=vec3(p.z+.35*p.x,p.y+.5*p.x,uFine>1.?0.:late);if(uFine>1.)vA.w*=1.-.97*ss(-.01,.09,-vD.y/length(vD)); // looked down upon, as in a fall, a low fan would lie on the back of the wave as a white cloth
 if(vA.w>.003&&late>0.){vec4 w=uW[1],v=uV[1];J j=clockLite(1,z);vT.y+=(.9-.42*uPl.x)*(j.tau+j.lag)*w.z;float row=rowOf(clamp(j.tau,-3.,v.z+${f1(PLUME.TAIL)}),v.z);vec4 c=atlas0(${LM.crest},row,j.m);float x=p.x-j.xr-j.shift-w.y*(atlas0(META,row,j.m).x+c.x),y=max(0.,w.y*j.amp*c.y);
  vA.w*=mix(1.,ss(.3,.95,abs(dot(normalize(vN),normalize(vD))))*ss(-.01,.16,(p.y-y*exp(-abs(x)/(1.2*w.y)))/w.y),late);} // over water that has broken the sheets are folded and hang across the view: seen on their edge they were glass panes with straight sides, and the next hump cut them off. There they fade sooner, and are soft where they come down to the water
 vL=uW[1].y;gl_Position=uVP*vec4(p,1);}`;
function f1(x: number) { return x.toFixed(2); }
export const PLUME_FS = `#version 300 es
precision highp float;in vec4 vA;in vec3 vD,vN;flat in float vL;in vec3 vT;out vec4 o;uniform sampler2D uBil;uniform vec3 uSun,uSunCol,uZen,uHor;uniform float uExp,uFine;
${TONE}
void main(){if(vA.w<.004)discard;float q=vA.z,d=0.;if(vT.z<1.){float m=texture(uBil,vec2(vA.x*.23+q*.03,vA.y*.07+.2)).a,n=texture(uBil,vec2(vA.x*.72+.35*m,vA.y*(uFine>1.?1.1:.10)-q*.09+.6)).a; // banks, and wisps drawn out along the way the water flies
 float near=uFine>1.?0.:1.-smoothstep(1.2,4.,length(vD)/vL);d=uFine>1.?.4*m+(1.-.4)*n:.45*m+.55*n;if(near>0.){vec2 P=vec2(vA.x,.55*vA.y-.12*q);float f=.6*texture(uBil,P*1.7+.12*m).a+.4*texture(uBil,mat2(.8,.6,-.6,.8)*P*4.7+.1*n).a;d=mix(d,.35*d+.65*f-.05,near);}} // near: from less than about 100 m the banks and wisps are wider than the picture, and the spray hung there as smooth grey drapes: there it is torn into puffs a few metres wide
 if(vT.z>0.){vec2 P=.6*vT.xy/vL;float g=texture(uBil,P*.31).a;d=mix(d,.4*g+.36*texture(uBil,P+.12*g).a+.24*texture(uBil,mat2(.8,.6,-.6,.8)*P*2.9).a,vT.z);} // once the lip has landed the air has stopped this water: it hangs in torn banks that belong to a place, drift with the wind and sink. By place and moment of launch the wisps stood upright over the broken wave, side by side, like rain in a drawing
 float turn=abs(dot(normalize(vN),normalize(vD))),low=smoothstep(-.06,.12,vD.y/length(vD)),th=mix(.24,.55,q)+.16*smoothstep(.35,.9,q)+.05*low,thick=vA.w*smoothstep(.04,.75,turn)*(1.+1.6*low)*smoothstep(th,th+.20,d)*mix(1.9,.42,sqrt(q))*smoothstep(0.,.05,q)*pow(max(0.,1.-q*q*${f1(1 / PLUME.END ** 2)}),1.5); // it thins and tears with age: how much spray lies in the line of sight, so sheets add up as fog does. turn: a sheet seen on its edge fades, so none draws an outline; low: from below the crest it stands against the sky and is torn further
 float most=uFine>1.?.5:1.,a=1.02*most*(1.-exp(-thick/most))-.02; /* there is always light through a sheet of a fan */ if(a<=0.)discard; // what is too thin to see is not drawn: the dust at the foot is paid from that (src/veil.glsl.js)
 float back=pow(max(dot(normalize(vD),uSun),0.),4.);vec3 c=mix(uHor,uZen,.35)*.78+uSunCol*(.10+.16*q+.40*back+1.1*(d-.5));o=vec4(tone(max(c,.05))*a,a);}`;
// The bank of a break with plume.dense (Mavericks): lower and closer than Nazare's, torn into streaks by the wind. A sheet seen on its edge fades there, so against the grey sky it has no rim. Near the eye, and looked down upon, it thins out: seen from inside or from behind it would be a grey pane, and from a little over the crest, as in a fall, it lay on the back of the wave as one.
export const BANK_VS = `#version 300 es
${SURFACE}
${NOISE}
layout(location=0) in vec2 aQ;uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uPl;uniform vec2 uZ; // wind on the water towards the shore m/s, size, sheet 0 to 1
out vec4 vA;out vec3 vD,vN;flat out float vM;
vec4 bank(float z,float q,out vec4 A){vec4 w=uW[1],v=uV[1];float L=w.y,sp=sqrt(9.81*L),age=q*(.8+.6*uPl.z)*sqrt(L/10.);A=vec4(0);
 J j=clockLite(1,z);float te=j.tau-age/w.z,s=z/L+v.y*7.,big=vn2(vec2(s*.55+uPl.z*3.,te*.45+v.y)),n=vn2(vec2(s*1.7+uPl.z*5.,te*1.5));
 float last=min(v.z+${f1(PLUME.TO)},uKind[1].z<2.?uKind[1].z+.4:99.),on=ss(${f1(PLUME.FROM)},-.9,te+.7*(big-.5))*(1.-ss(last-1.2,last,te))*(1.-ss(.1,.5,j.open))*ss(.05,.3,abs(j.amp));on*=mix(1.,ss(.0,.35,q),ss(v.z+.2,v.z+1.2,te))*(1.-.45*ss(v.z+.4,v.z+1.6,te)); // once the lip has landed the bank has no root left: it hangs behind the lumps and hides none
 age*=ss(.002,.06,on); // where nothing leaves the crest the sheet shrinks to a line on it: thrown away there, its last triangles would stand as panes across the picture
 float grown=mix(.22,1.,ss(${f1(PLUME.FROM)},.9,te)),row=rowOf(clamp(te,-3.,v.z+2.),v.z),xm=atlas0(META,row,j.m).x;vec4 a=mix(atlas0(${LM.crest},row,j.m),atlas0(${LM.tip - 10},row,j.m),(.30-.28*uPl.z)*ss(-.6,.2,te)*(1.-ss(.3,.8,te))); // from the crest again once the lip hangs low: what leaves that is left behind by the wave and would blow through the tube
 vec3 p=vec3(j.xr+j.shift+L*(xm+a.x),L*j.amp*(a.y-.012),z),v0=vec3(mix(.95,.55,uPl.z)*sp,(.20+.78*uPl.z)*mix(.55,1.35,big)*mix(.75,1.22,n)*grown*uPl.y*sp*(.6+.8*vn2(vec2(s*2.1+uPl.z*9.,te*.9))),0.),vt=vec3(uPl.x*.85,-.9,0.); // the sheets furthest back rise highest
 float k=1.6/sqrt(L/10.),e=(1.-exp(-k*age))/k;p+=vt*age+(v0-vt)*e; // slowed by the air until it moves with the wind
 vec3 d=p-uEye;float far=length(d);A=vec4(s,te,q,on*mix(.45,1.,grown)*ss(.25*L,1.7*L,far)*(1.-.92*ss(-.04,.10,-d.y/far))*ss(0.,.12,min(z-uZ.x,uZ.y-z)/(uZ.y-uZ.x)));return vec4(p,1);}
// vN: which way the sheet faces, smooth from place to place. Taken from the picture it was one direction for each triangle, and the bank looked like folded paper.
void main(){float z=mix(uZ.x,uZ.y,aQ.x),q=aQ.y*(.35+.65*aQ.y),h=.02*uW[1].y;vec4 A;vN=vec3(0,1,0);vec4 p=bank(z,q,vA);if(vA.w>.003){vec4 r=bank(z+h,q,A),u=bank(z,q+.02,A);vN=normalize(cross(r.xyz-p.xyz,u.xyz-p.xyz)+1e-6);
  vec4 w=uW[1],v=uV[1];J j=clockLite(1,z);float row=rowOf(clamp(j.tau,-3.,v.z+2.),v.z),x=p.x-j.xr-j.shift-w.y*(atlas0(META,row,j.m).x+atlas0(${LM.crest},row,j.m).x),y=w.y*j.amp*atlas0(${LM.crest},row,j.m).y;vA.w*=(1.-ss(-.02,.09,x/w.y))*ss(-.03,.08,(p.y-y*exp(min(x,0.)/(1.2*w.y)))/w.y);} // where the crest is now: never in front of it, and soft where it comes down on the back of the wave, so no water cuts it
 vM=1.-pow(.38,.2*uPl.w);vD=p.xyz-uEye;gl_Position=uVP*p;}`;
export const BANK_FS = `#version 300 es
precision highp float;in vec4 vA;in vec3 vD,vN;flat in float vM;out vec4 o;uniform sampler2D uFoam;uniform vec3 uSun,uSunCol,uZen,uHor;uniform float uExp;
${TONE}
void main(){if(vA.w<.004)discard;vec4 m=texture(uFoam,vec2(vA.x*.075+vA.z*.02,vA.y*.05+.2)),n=texture(uFoam,vec2(vA.x*.31,vA.y*.045-vA.z*.03+.6)); // smooth banks, and wisps drawn out along the way up
 float d=m.b*.55+m.a*.5+n.a*.35,turn=abs(dot(normalize(vN),normalize(vD))); // a sheet seen on its edge fades, or its folds show as lines; the dense one is eaten away there
 float a=vA.w*smoothstep(.0,.98,turn)*smoothstep(0.,.04,vA.z)*smoothstep(vA.z*.95-.12,vA.z*.95+.42,d)*(1.-vA.z*mix(vA.z,1.,.4));float e=texture(uFoam,vec2(vA.x*.62+.03*m.a,vA.y*.17-vA.z*.12)).a*.65+n.a*.45;float cut=.95*vA.z*vA.z+.15*vA.z+.55*(1.-turn)*(1.-turn);a*=smoothstep(cut-.02,cut+.50,e)*mix(1.,2.1,turn)*(.55+.75*m.a);if(a<.004)discard;a=vM*(1.-exp(-a/vM)); // vM: all sheets together hide .62 of what is behind them, however many there are
 float back=pow(max(dot(normalize(vD),uSun),0.),4.);vec3 c=mix(uHor,uZen,.35)*mix(.42,.6,vA.z)+uSunCol*(.03+.08*vA.z+.3*back+.55*(d-.55));o=vec4(tone(c)*a,a);}`;
// What a break has: its own plume, or where a wave of ordinary size meets an offshore wind (breaks.js, veil) the same sheets low over the lip: a fan of fine spray, streaked along the wind, thickest where it leaves the crest and gone after a few metres. Until now that was mist of its own (src/spindrift.js), blobs of up to a quarter of the wave's height that hung over it like fog.
export interface Plume { size: number; dense?: number | boolean; fine?: number; thick?: number }
export const FAN = { size: 0.62, fine: 2.2, thick: 5 };
export const plumeOf = (b: { plume?: Plume; veil?: number }): Plume | undefined => b.plume || (b.veil ? FAN : undefined);
// The program of a break's bank (def.plume), made once; src/boot.js asks for it early.
export const plumeProgram = (e: Gpu, P0: { dense?: number | boolean }) => P0.dense ? e.programs.bank ||= e.program(BANK_VS, BANK_FS, ['aQ']) : e.programs.plume ||= e.program(PLUME_VS, PLUME_FS, ['aQ']);
// Draws the plume of every wave in list whose crest is throwing some. Returns the triangles.
export function drawPlume(e: BreakGpu & { rows?: object | null; plumeVao?: WebGLVertexArrayObject }, list: Wave[], t: number, vp: Float32Array, cam: Camera) {
  const F = e.field, P0 = plumeOf(F.def); if (!P0) return 0; const gl = e.gl, { NZ, NA, SHEETS, FROM, TO, TAIL } = PLUME, kn = offshore(F) * 0.514, away = (C: number) => C + kn; // spray is left behind by the wave's own speed, more with wind against it
  const thick = P0.thick ? P0.thick * veilOf(F) * (F.def.veil || 0) : 1; if (thick <= 0) return 0; // a fan only with wind from the land
  const size = P0.size * Math.min(1.2, Math.max(0, away(F.C) / (F.C + 5))), o = {} as Joint, hot = list.filter(w => { if (size < 0.05) return false; for (let c = -8; c <= 8; c++) { F.when(w, w.zp + w.reach * c / 8, t, o); if (o.tau > FROM - 0.4 && o.tau < w.td + (P0.dense ? TO : TAIL) + 1.6 && o.open < 0.5) return true; } return false; }); if (!hot.length) return 0;
  const much = Math.min(PLUME.MOST, (Math.max(0, away(F.C)) / (F.C + PLUME.USUAL)) ** 3.4); // the water torn off a crest grows with the wind over it to the power 3.4, as whitecaps do (Monahan and O'Muircheartaigh 1980 give 3.41); the wave's own speed is most of that wind, so in still air it smokes too, about half as much
  const P = plumeProgram(e, P0); if (!e.plumeVao) { const V: number[] = [], I: number[] = []; for (let a = 0; a <= NA; a++) for (let i = 0; i <= NZ; i++) V.push(i / NZ, a / NA); for (let a = 0; a < NA; a++) for (let i = 0; i < NZ; i++) { const k = a * (NZ + 1) + i; I.push(k, k + 1, k + NZ + 1, k + 1, k + NZ + 2, k + NZ + 1); } e.plumeVao = e.vao([[0, new Float32Array(V), 2]], new Uint32Array(I)); }
  gl.useProgram(P.p); const u = P.u; e.bind(P, [['uA0', e.tex.a0, 1], P0.dense ? ['uFoam', e.tex.foam] : ['uBil', e.tex.billow]]); e.breakUniforms(u, t); gl.uniform3fv(u.uSun, e.L.sun); gl.uniform3fv(u.uSunCol, e.lit.sunCol); gl.uniform3fv(u.uZen, e.L.air.zen); gl.uniform3fv(u.uHor, e.L.air.hor); gl.uniform1f(u.uExp, e.exposure); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); if (u.uFine) gl.uniform1f(u.uFine, P0.fine || 1);
  const n = P0.dense ? (e.rows ? { high: 3, medium: 2, low: 1 } : { high: 4, medium: 3, low: 2 })[e.q.name] || 2 : SHEETS[e.q.name] || 3; gl.bindVertexArray(e.plumeVao); for (const w of hot) { e.waveUniforms(u, w, t); gl.uniform2f(u.uZ, w.zp - 1.05 * w.reach, w.zp + 1.05 * w.reach); for (let k = n - 1; k >= 0; k--) { gl.uniform4f(u.uPl, -kn, size, n > 1 ? k / (n - 1) : 0.6, 5 / n * (P0.dense ? 1 : much) * thick); gl.drawElements(gl.TRIANGLES, NZ * NA * 6, gl.UNSIGNED_INT, 0); } }
  return hot.length * n * NZ * NA * 2;
}
