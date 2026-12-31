// Torn films of water that a landing lip throws up, at the hollow breaks: the baked splashes of src/bursts.js on the paths of thrown heads of src/crowd.js, each in the place of one of them. Drawing only, and only with the graphics switch "skin".
import { shadedVS } from './clouds.glsl.js'; import { BORN, CARD_FS, f, LAID, WAS } from './burstcards.js'; import { BOX, FLOW, FOOT, G, SHAPES, SIZE, SPREAD, STAGES, TO } from './bursts.js'; import { CELLS, CROWD_VS, headsOf, LANDED } from './crowd.js';
import type { Prog } from './draw.js';
import type { Wave } from './field.js';
import type { Eye, WaveEngine } from './engine.js';
import type { BurstCards } from './burstcards.js';
export const FILMED: ReadonlySet<string> = new Set(['pipeline']), SHARE = 0.4; // where; and how many of the jets thrown within LANDED of the lip's landing are films. Higher up the pile they stood like fingers of paint, and at Teahupo'o they were torn paper before dark water
// The launch of a head, word for word as the crowd has it: clock, place and speed. What cannot be a film is left at once.
const cut = (a: string, b: string) => { const i = CROWD_VS.indexOf(a), j = CROWD_VS.indexOf(b, i); if (i < 0 || j < 0) throw new Error('films: the launch in crowd.js has moved'); return CROWD_VS.slice(i, j + b.length); };
const HEAD = CROWD_VS.slice(0, CROWD_VS.indexOf('void main(){')), LAUNCH = cut('float i=float(gl_InstanceID)', 'p=lip?p0:p0+vt*age+(v0-vt)*e;').replace(/\/\*[^]*?\*\/|\/\/[^\n]*/g, '').replace('vec4 w=uW[1]', `if(g.y>=.36||h11(s+23.)>=${f(SHARE)})return;vec4 w=uW[1]`).replace(`if(jet&&te<v.z+${LANDED}&&h11(s+23.)<uFilm)return;`, `if(!jet||te>=v.z+${LANDED})return;`);
export const FILM_VS = shadedVS(`${HEAD}out vec3 vPos;out vec4 vU,vD;flat out vec4 vL;uniform vec3 uFlow[${SHAPES.length}];uniform vec4 uBox[${SHAPES.length * STAGES}],uKeep;uniform float uPx;
${WAS}
void main(){gl_Position=vec4(2.,2.,2.,1.);vQ=aQ;vA=vB=vec4(0);vH=0.;vR=vP=vec2(1);vPos=vec3(0);vU=vL=vD=vec4(0);vS=vZ=vec3(0);
 ${LAUNCH}
 {vec4 b=vec4(h11(s+n*2.9+31.),h11(s+n*4.1+32.),h11(s+n*6.7+33.),h11(s+n*8.3+34.));float hard=mix(1.3,2.1,b.x*b.x),top=hard*hard*v0.y*v0.y/19.62,S=min(1.4*top,.42*L),unit=sqrt(S*${f(G / 9.81)}),t=${f(BORN)}+age/unit,left=(end-te)*w.z;if(t>${f(TO)}||S<.09*L)return; // hard: a film leaves faster than the round heads, it is the water that the lip itself throws up. As large as it flies high, so that its water falls as fast as all water
 vec3 P=vec3(p.x,p0.y+.05*S,p.z),E=uEye-P;float d=length(E),fade=(1.-ss(.8,1.,age/left))*ss(4.,5.5,d/S)*(uKeep.w>0.?ss(0.,.5,distance(P,uKeep.xyz)-max(3.,1.5+S)):1.);if(fade<=0.)return;
 vec3 Y=normalize(vec3(.6*v0.x/max(v0.y,1.),1.,.6*v0.z/max(v0.y,1.))),X=normalize(cross(Y,E));Y=normalize(Y+.2*cross(E/d,X));P.x+=.3*S*abs(X.x);int k=int(b.y*${f(SHAPES.length - 0.01)});
${LAID} vec3 o=(X*(e.x-.5)*(b.z<.5?-1.:1.)+Y*(e.y-${f(FOOT)}))*S*fade;
 // P.x: on the shore side of the lip, where the water is thrown; without it half of a film stood inside the tube, white dots before its dark mouth. Nearer than 4 of its own heights there is none: that near they were blobs
 vPos=P+o;vL=vec4(float(k)*${f(STAGES)}+l,j-l,S*fade/d*uPx*${f(4 * SPREAD / SIZE)},mix(.94,1.04,b.w));vec3 er=E/d;vS=.5*(foamSky(.5*(skyOf(normalize(vec3(er.x,.22,er.z)))+skyOf(normalize(vec3(uSun.x,.22,uSun.z)))))+foamSky(skyOf(vec3(0,1,0))))*vec3(.94,1.,1.07);gl_Position=uVP*vec4(vPos,1);}}
`, 'vPos.xz');
// As the splashes, but without their loose drops, which hung before the dark mouth of the tube as white dots, and with a softer edge: before the smooth lip a sharp one looked cut out
const swap = (s: string, a: string, b: string) => { if (!s.includes(a)) throw new Error('films: burstcards.js has changed'); return s.replace(a, b); };
export const FILM_FS = swap(swap(CARD_FS, 'cut=specks();', 'discard;'), '(m.r-.5)*max(vL.z,1.)+.5', '(m.r-.5)*max(vL.z*.3,1.)+.5');
export class Films {
  e: WaveEngine; P: Prog; cards: BurstCards;
  constructor(e: WaveEngine, cards: BurstCards) { this.e = e; this.cards = cards; this.P = e.program(FILM_VS, FILM_FS.replaceAll('CUT', e.samples > 1 ? '.02' : '.5'), ['aQ']); }
  // Among the heads of the crowd, after their solid middles: solid too, so they need no order among themselves
  draw(spray: Wave[], t: number, vp: Float32Array, view: Float32Array, cam: Eye) {
    const { e, P } = this, F = e.field, gl = e.gl, u = P.u, c = e.clear, per = headsOf(e), soft = e.samples > 1; let n = 0; if (!F.billows || !per) return 0;
    gl.useProgram(P.p); e.bind(P, [['uA0', e.tex.a0, 1], ['uBurst', this.cards.tex!, 1], ['uEnv', e.env.t]]); e.breakUniforms(u, t); e.sky(u, t); e.skyMap.cast(u); gl.uniform1f(u.uExp, e.exposure); gl.uniform1f(u.uTorn, F.def.crowd?.[2] ?? 0); gl.uniform1f(u.uThick, F.def.crowd?.[6] ?? 0.2); gl.uniform3fv(u.uNear, F.def.crowdNear || [0, 0, 0]); gl.uniform1f(u.uEnd, F.def.crowdEnd || 0);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uRight, view[0], view[4], view[8]); gl.uniform3f(u.uUp, view[1], view[5], view[9]); gl.uniform3fv(u.uEye, cam.eye); gl.uniform2f(u.uAir, F.air.off * 0.514, F.air.cross * 0.514); gl.uniform4f(u.uC, 1, 1, F.def.crowd?.[0] ?? 1, F.def.crowd?.[3] ?? 0); gl.uniform1f(u.uAcross, 0);
    gl.uniform4fv(u.uBox, BOX); gl.uniform3fv(u.uFlow, SHAPES.flatMap(k => [FLOW[k].radial, FLOW[k].wide, FLOW[k].lean])); gl.uniform1f(u.uPx, Math.abs(vp[5] || 1) * gl.drawingBufferHeight / 2); gl.uniform4f(u.uKeep, c ? c[0] : 0, c ? c[1] : 0, c ? c[2] : 0, c ? 1 : 0);
    gl.disable(gl.BLEND); gl.depthMask(true); if (soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(e.quad); const past = F.def.crowdEnd || 1.05;
    for (const w of spray) { if (w.limit < 2) continue; e.waveUniforms(u, w, t); for (const [a, m] of e.sprayRuns(w, t, w.td, w.td + 4.7, CELLS, past, F.def.crowdEnd ? 0.85 : 0.44)) { gl.uniform4f(u.uP, w.zp - past * w.reach, w.zp + past * w.reach, per, a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m * per); n += m * per * 2; } }
    if (soft) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); return n;
  }
}
