// The sign for him while the water hides him, seen from above it: an outline of him as he tumbles, one width on the screen whatever the distance, and how deep he is. It is a drawing and no picture of a man: warm orange with a thin dark edge, nothing inside. As soon as he is at the top it is gone, and the man himself is there.
// The outline is worked out for each pixel from the round limbs body.js has for his shadow, as they lie on the screen: one small rectangle, no mesh and no picture of its own. The same in a film and a replay.
//   sign.frame(engine, vp, { eye, man, hips, level, board }); level: height of the water over his middle, m. board: { p, q, spec, level }
import { NC, compileLater, qrot } from './body.js';
export const SIGN = { on: 0.45, off: 0.35, head: 0.05, line: 2.4, thin: 1.5, edge: 1.2, grow: 2, ring: 7, knots: 8, most: 12 }; // on, off: m of water over his middle from which it stands, and under which it goes; head: m his head has to be under; the rest in points of the screen: width of his outline and of all else, of the dark edge, how much fuller than he the shape is, radius of the ring; knots, most: how many metres are marked on the line, and told
// To compare: ?ghost=1 to 6, 0 for the shape that was there before
const KINDS = [null, {}, { line: 1, shrinks: 1 }, { fades: 1 }, { flat: 1, told: 1 }, { line: 1, told: 1 }, { line: 1, knots: 1 }];
const asked = +(new URLSearchParams(globalThis.location?.search || '').get('ghost') ?? NaN), KIND = asked >= 0 && asked < KINDS.length ? asked : 5;
const NB = 4, LONG = [[-0.40, -0.14, 0.74], [-0.14, 0.12, 0.97], [0.12, 0.32, 0.84], [0.32, 0.44, 0.44]]; // the board: from, to, in lengths of it, and how wide there, in halves of its width
const VS = `#version 300 es
uniform vec4 uBox;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(mix(uBox.xy,uBox.zw,c),0.,1.);}`;
const FS = `#version 300 es
precision highp float;uniform vec4 uC[${NC}],uB[${NB}];uniform float uR[${NC}],uBR[${NB}];uniform vec4 uL,uRing,uTell,uHow;uniform vec2 uKnot[${SIGN.knots}];uniform float uPx;uniform ivec3 uN;uniform sampler2D uText;out vec4 o;
float seg(vec2 p,vec4 s){vec2 b=s.zw-s.xy,a=p-s.xy;return length(a-b*clamp(dot(a,b)/max(dot(b,b),1e-3),0.,1.));}
float join(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float C=0.,D=0.; // what is orange, what is dark, 0 to 1
void ink(float d,float w,float a){C=max(C,a*clamp(.5+.5*w-d,0.,1.));D=max(D,a*clamp(.5+.5*w+${SIGN.edge.toFixed(1)}*uPx-d,0.,1.));}
void main(){vec2 p=gl_FragCoord.xy;float k=7.*uPx,f=1e5,g=1e5,w=uHow.x;
 if(uN.x>0){for(int i=0;i<${NC};i++)f=join(f,seg(p,uC[i])-uR[i],k);float a=1.;if(uHow.y>0.){float q=fract((p.x+p.y)/(9.*uPx));a=mix(1.,smoothstep(.0,.12,q)*(1.-smoothstep(.5,.62,q)),uHow.y);}if(uHow.z>0.)ink(f,0.,.8);else ink(abs(f),w,a);}
 if(uN.y>0){for(int i=0;i<${NB};i++)g=join(g,seg(p,uB[i])-uBR[i],k);ink(abs(g),${SIGN.thin.toFixed(1)}*uPx,.75*smoothstep(0.,uPx,f-2.*uPx));}
 if(uL.x>=0.){float t=${SIGN.thin.toFixed(1)}*uPx;vec2 r=(p-uRing.xy)/vec2(1.,uRing.w);float d=abs(length(r)-uRing.z)*mix(uRing.w,1.,abs(r.x)/max(length(r),1e-3));float out_=smoothstep(.5*w,.5*w+uPx,f);ink(length(r)<uRing.z?1e5:seg(p,uL),t,out_);ink(d,1.3*t,1.);for(int i=0;i<uN.z;i++)ink(length(p-uKnot[i]),5.5*uPx,out_);}
 float a=max(C,D*.6);vec3 c=mix(vec3(.02,.06,.08),vec3(1.,.50,.05),C/max(a,1e-3));o=vec4(c*a,a);
 if(uTell.z>0.){vec2 q=(p-uTell.xy)/uTell.zw;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 T=texture(uText,vec2((uHow.w+q.x)/${SIGN.most.toFixed(1)},1.-q.y));o=T+o*(1.-T.a);}}
 if(o.a<.004)discard;}`;
export function createSign(gl) {
  const c = new Float32Array(4 * NC), r = new Float32Array(NC), b = new Float32Array(4 * NB), br = new Float32Array(NB), kn = new Float32Array(2 * SIGN.knots), A = [0, 0, 0], Q = [0, 0, 0]; let P = null, wanted = false, vao = null, text = null, on = false, bon = false;
  const label = () => { const n = SIGN.most, w = 96, h = 48, cv = document.createElement('canvas'), x = (cv.width = n * w, cv.height = h, cv.getContext('2d')); x.font = '650 34px system-ui, -apple-system, sans-serif'; x.textBaseline = 'middle'; x.lineJoin = 'round'; for (let i = 0; i < n; i++) { const s = i + 1 < n ? `${i + 1} m` : `${n}+ m`; x.lineWidth = 8; x.strokeStyle = 'rgba(5,15,20,.8)'; x.strokeText(s, i * w + 5, h / 2, w - 8); x.fillStyle = '#ff9a2e'; x.fillText(s, i * w + 5, h / 2, w - 8); } text = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, text); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  return {
    kind: KIND, get on() { return on; }, prepare() { if (wanted) return; wanted = true; vao = gl.createVertexArray(); compileLater(gl, VS, FS).then(q => { P = q; }, () => {}); },
    // Is it he or the sign? One or the other, asked before he is drawn. deep: m of water over his middle, head: over his head
    asks(deep, head) { on = deep > (on ? SIGN.off : SIGN.on) && head > SIGN.head; return on && !!P && this.kind > 0; },
    off() { on = bon = false; },
    frame(engine, vp, { eye, man, hips, level, board }) {
      if (!P || !on || !this.kind) return; const how = KINDS[this.kind], W = engine.canvas.width, H = engine.canvas.height, px = H / (engine.canvas.clientHeight || H) * (Math.min(engine.canvas.clientWidth, engine.canvas.clientHeight) >= 700 ? 1.35 : 1) /* a tablet is held further away */, cot = Math.hypot(vp[1], vp[5], vp[9]); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, bad = false;
      const at = (q, out) => { const w = vp[3] * q[0] + vp[7] * q[1] + vp[11] * q[2] + vp[15]; if (w < 0.3) { bad = true; return 1; } out[0] = ((vp[0] * q[0] + vp[4] * q[1] + vp[8] * q[2] + vp[12]) / w * 0.5 + 0.5) * W; out[1] = ((vp[1] * q[0] + vp[5] * q[1] + vp[9] * q[2] + vp[13]) / w * 0.5 + 0.5) * H; return w; }, take = (p, m) => { x0 = Math.min(x0, p[0] - m); y0 = Math.min(y0, p[1] - m); x1 = Math.max(x1, p[0] + m); y1 = Math.max(y1, p[1] + m); };
      for (let i = 0; i < NC; i++) { const R = man.ca[4 * i + 3] * (i === 2 ? 1.35 : 1.1) /* his head tells which way up he is */, w = at(man.ca.subarray(4 * i, 4 * i + 3), A); at(man.cb.subarray(3 * i, 3 * i + 3), Q); const q = r[i] = R * 0.5 * H * cot / w + SIGN.grow * px; c.set([A[0], A[1], Q[0], Q[1]], 4 * i); take(A, q + 6 * px); take(Q, q + 6 * px); }
      const xl = x0, xr = x1; let many = 0; if (board?.spec) { bon = board.level - board.p[1] > (bon ? SIGN.off : SIGN.on); if (bon) { const L = board.spec.L, X = qrot(board.q, [1, 0, 0]), Z = qrot(board.q, [0, 0, 1]), put = (s, v, h) => [0, 1, 2].map(i => board.p[i] + X[i] * s * L + Z[i] * h * v), M = [0, 0], N = [0, 0], w = at(put(0, 0, 0), M); at(put(0, 1, board.spec.half), N); at(put(0.3, 0, 0), A); const dx = A[0] - M[0], dy = A[1] - M[1], l = Math.hypot(dx, dy) || 1, wide = Math.max(Math.abs((N[0] - M[0]) * dy - (N[1] - M[1]) * dx) / l, 0.04 * 0.5 * H * cot / w); for (let i = 0; i < NB; i++) { at(put(LONG[i][0], 0, 0), A); at(put(LONG[i][1], 0, 0), Q); br[i] = wide * LONG[i][2] + 0.5 * SIGN.grow * px; b.set([A[0], A[1], Q[0], Q[1]], 4 * i); take(A, br[i] + 5 * px); take(Q, br[i] + 5 * px); } many = 1; } }
      const deep = Math.max(0, level - hips[1]), k = Math.min(1, Math.max(0, (deep - 0.4) / 4)), u = P.u, ring = [0, 0, 0, 1], line = [-1, 0, 0, 0]; let n = 0; at(hips, A); const mid = [A[0], A[1]];
      const top = [hips[0], level, hips[2]], wt = at(top, Q), rr = (how.shrinks ? 13 - 8 * k : SIGN.ring) * px; { const e = eye, dy = e[1] - level, d = Math.hypot(e[0] - top[0], dy, e[2] - top[2]) || 1; ring[0] = Q[0]; ring[1] = Q[1]; ring[2] = rr; ring[3] = Math.min(1, Math.max(0.42, Math.abs(dy) / d)); }
      if (how.line) { line.splice(0, 4, mid[0], mid[1], Q[0], Q[1]); take(Q, rr + 5 * px); take(mid, 6 * px); if (how.knots) for (; n < SIGN.knots && n + 1 < deep - 0.15; n++) { at([top[0], level - n - 1, top[2]], A); kn[2 * n] = A[0]; kn[2 * n + 1] = A[1]; } }
      const tell = [0, 0, 0, 0]; if (how.told) { if (!text) label(); const h = 24 * px, w = 48 * px; tell[2] = w; tell[3] = h; tell[0] = xr + 1 * px; tell[1] = mid[1] - h / 2; /* beside him and not at the ring, which may stand behind the word */ if (tell[0] + w > W) tell[0] = xl - w - 1 * px; take([tell[0] + w / 2, tell[1] + h / 2], w / 2); }
      if (bad || wt < 0.3 || x1 < 0 || y1 < 0 || x0 > W || y0 > H) return;
      gl.useProgram(P.p); gl.uniform4f(u.uBox, Math.max(-1, x0 / W * 2 - 1), Math.max(-1, y0 / H * 2 - 1), Math.min(1, x1 / W * 2 - 1), Math.min(1, y1 / H * 2 - 1)); gl.uniform4fv(u.uC, c); gl.uniform1fv(u.uR, r); gl.uniform4fv(u.uB, b); gl.uniform1fv(u.uBR, br); gl.uniform4fv(u.uL, line); gl.uniform4fv(u.uRing, ring); gl.uniform4fv(u.uTell, tell); gl.uniform2fv(u.uKnot, kn); gl.uniform1f(u.uPx, px); gl.uniform3i(u.uN, 1, many, n);
      gl.uniform4f(u.uHow, (how.fades ? 3.4 - 2 * k : SIGN.line) * px, how.fades && deep > 1.5 ? 1 : 0, how.flat ? 1 : 0, Math.min(SIGN.most, Math.max(1, Math.round(deep))) - 1); gl.activeTexture(gl.TEXTURE0); if (text) gl.bindTexture(gl.TEXTURE_2D, text); gl.uniform1i(u.uText, 0);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    },
    dispose() { if (P) gl.deleteProgram(P.p); if (vao) gl.deleteVertexArray(vao); if (text) gl.deleteTexture(text); P = null; },
  };
}
