// Streamers: thin ribbons that lie in the wind he feels and hang when there is none. One shape for all of them: the hand wing (wing.js) has it in its own shader, everything else that has cloth draws them with createStreamers().
// Green, whoever's they are, as the wind he feels is on the dial of the instruments; the true wind is white, there and in breeze.js.
//   const s = createStreamers(gl, [0.6, 0.6, 0.95]); s.draw(view, { p, q, at: [[x, y, z], ...], wind: [x, y, z] })
// lengths in m, one for each streamer; p, q: where the thing is, as for a mesh of craft/mesh.js; at: where each streamer is tied on, in the axes of the thing, told anew for every picture because cloth moves; wind: the air past it in the world, m/s (the air's speed less its own). After the cloth, for their edges are blended.
import { compile, qrot, paintCode } from './body.js'; import { AIR, WATER, setAir } from './air.js';
import type { View } from './air.js';
// One point of a streamer. root: where it is tied on; u: 0 there to 1 at its end; side: -1 or 1; L: its length; k: its number, so that no two wave alike; clock: of the waves that run along it; flow: the air past it, and q: how the thing is turned, for it hangs down in the world; px: half the least width that is still drawn. Out: the point, which way it looks, how much of that width is really there
export const STREAMER = `void streamer(vec3 root,float u,float side,float L,float k,float clock,vec3 flow,vec4 Q,float px,out vec3 p,out vec3 n,out float bold){float v=length(flow),go=smoothstep(.5,4.,v);vec3 down=vec3(-2.*(Q.x*Q.y+Q.w*Q.z),-(1.-2.*(Q.x*Q.x+Q.z*Q.z)),-2.*(Q.y*Q.z-Q.w*Q.x)),d=normalize(flow+down*2.2*mix(1.,.35+.65*u,go)),A=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))),B=cross(A,d);
  float f=k*1.9,q=u*(5.+3.*L)-clock,r=u*go*L;p=root+d*u*L*(1.-.06*go)+B*r*(.085*sin(q+f)+.040*sin(1.7*q+2.*f))+A*r*(.060*sin(q+1.3+f)+.030*sin(1.7*q+f));float tw=.7*sin(u*3.+f)+go*u*.8*sin(q+f+.6);vec3 W=cos(tw)*B+sin(tw)*A;n=cross(d,W);float wide=.021*(1.-.45*u*u),W0=max(wide,px);p+=W*side*W0;bold=wide/W0;}`;
// its colour, with a dark end; u: along it, dark: the colour of the end
export const STREAMER_DYE = (u: string, dark: string) => `mix(vec3(.20,.90,.18),${dark},smoothstep(.955,.965,${u}))`;
export const MOST = 12, PIECES = 14; // streamers in one draw, pieces of each
const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aS;uniform mat4 uVP;uniform vec3 uAt,uEye,uFlow,uRoot[${MOST}];uniform vec4 uQ;uniform float uLong[${MOST}],uClock,uPix;${WATER}
${STREAMER}
out vec3 vP,vN;out vec2 vS;vec3 turn(vec3 v){return v+2.*cross(uQ.xyz,cross(uQ.xyz,v)+uQ.w*v);}
void main(){int k=int(aS.z+.5);vec3 p,n;float bold;streamer(uRoot[k],aS.x,aS.y,uLong[k],aS.z,uClock,uFlow,uQ,.75*uPix*distance(uEye,uAt+turn(uRoot[k])),p,n,bold);vS=vec2(aS.x,bold);vP=uAt+turn(p);vN=turn(n);gl_Position=seen(uVP,vP,uEye,0.);}`, FS = `#version 300 es
precision highp float;in vec3 vP,vN;in vec2 vS;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform float uExp;
${AIR}
void main(){vec3 SC=uSunCol,SK=uSky,GR=uGround,N=normalize(vN),V=normalize(uEye-vP),S=normalize(uSun);light(vP,SC,SK,GR);if(dot(N,V)<0.)N=-N;vec3 c=${STREAMER_DYE('vS.x', 'vec3(.012,.025,.075)')};
 float nl=max(dot(N,S),0.),bl=max(-dot(N,S),0.),thru=.55;c=c*(SC*nl*(1.-.35*thru)+mix(GR,SK,.5+.5*N.y)*(1.-.3*thru))+pow(c,vec3(1.12))*thru*(SC*bl+mix(GR,SK,.5-.5*N.y)*.75);
 c=far(c,vP,uEye);c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),sqrt(vS.y));}`;
export const streamerCode = (): [vs: string, fs: string] => [VS, paintCode(FS)];
const programs = new WeakMap<WebGL2RenderingContext, ReturnType<typeof compile>>();
// what a streamer knows of the wind: it follows in about a tenth of a second, and the waves run faster in more of it. Kept apart from the drawing so that it can be tried without a screen
export class Blown { flow = new Float32Array([0, 0, 0]); clock = 0; last: number | null = null;
  step(past: number[], t: number | null) { const dt = t === null || this.last === null ? -1 : t - this.last, on = dt >= 0 && dt < 0.5, k = on ? 1 - Math.exp(-dt / 0.12) : 1; for (let i = 0; i < 3; i++) this.flow[i] += (past[i] - this.flow[i]) * k; if (on) this.clock = (this.clock + dt * (5 + 2.2 * Math.hypot(past[0], past[1], past[2]))) % (20 * Math.PI); /* 20 pi: both waves in it have then come round */ this.last = t; return this; } }
export function createStreamers(gl: WebGL2RenderingContext, lengths: number[]) {
  const n = lengths.length; if (n > MOST) throw new Error(`at most ${MOST} streamers in one draw`); let P = programs.get(gl); if (!P) programs.set(gl, P = compile(gl, ...streamerCode()));
  const v: number[] = [], ix: number[] = []; for (let k = 0; k < n; k++) { const o = v.length / 3; for (let i = 0; i <= PIECES; i++) for (const e of [-1, 1]) v.push(i / PIECES, e, k); for (let i = 0; i < PIECES; i++) { const a = o + 2 * i; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); gl.bindVertexArray(null);
  const air = new Blown(), long = new Float32Array(MOST), root = new Float32Array(3 * MOST); long.set(lengths);
  return { triangles: ix.length / 3, air, draw(view: Omit<View, 'exposure' | 't'> & { exposure?: number; t?: number }, { p, q, at, wind }: { p: number[]; q: number[]; at: number[][]; wind: number[] }) { const u = P!.u, m = view.vp; air.step(qrot([-q[0], -q[1], -q[2], q[3]], wind), view.t ?? null); for (let k = 0; k < n; k++) root.set(at[k], 3 * k);
    gl.useProgram(P!.p); gl.uniformMatrix4fv(u.uVP, false, m); gl.uniform3fv(u.uAt, p); gl.uniform4fv(u.uQ, q); gl.uniform3fv(u.uFlow, air.flow); gl.uniform1f(u.uClock, air.clock); gl.uniform3fv(u.uRoot, root); gl.uniform1fv(u.uLong, long); gl.uniform1f(u.uPix, 2 / (Math.hypot(m[1], m[5], m[9]) * gl.drawingBufferHeight)); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSun, view.sun); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uGround, view.ground); gl.uniform1f(u.uExp, view.exposure ?? 0.92); setAir(gl, u, view);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); gl.disable(gl.BLEND); },
    dispose() { gl.deleteVertexArray(vao); gl.deleteBuffer(vb); gl.deleteBuffer(ib); } };
}
