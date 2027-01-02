// Arrows, lines and dots in the scene, for looking at velocities and forces. One quad per mark, instanced: one draw call per named set, two when the set also shows through water.
// Reached as engine.debug. Nothing here exists until it is first asked for. See docs/DEBUG.md.
//   engine.debug.arrows([{ at: [x, y, z], v: [vx, vy, vz], color: '#e76624' }], { name: 'fins', scale: 0.001 })   // metres drawn per unit of v
//   engine.debug.lines([{ from, to, color }]); engine.debug.points([{ at, color, size }]); engine.debug.clear('fins')
// A set stays on screen until the same name is given again, or cleared.
export const MARK = { a: 0, b: 3, color: 6, kind: 10, width: 11, stride: 12 }; // start, end, rgba, 1 for an arrow head, 2 for a triangle vertex, thickness in metres
const rgba = new Map();
export function colorOf(c) { // '#rrggbb', '#rrggbbaa' or [r, g, b, a] from 0 to 1
  if (typeof c !== 'string') return c ? c.length > 3 ? c : [c[0], c[1], c[2], 1] : [1, 1, 1, 1]; let v = rgba.get(c); if (v) return v; if (!/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(c)) throw new Error('colour must be #rrggbb: ' + c);
  v = [1, 3, 5, 7].map(i => i < c.length ? parseInt(c.slice(i, i + 2), 16) / 255 : 1); rgba.set(c, v); return v;
}
export class Batch { // a growing list of marks in one flat array
  constructor(o = {}) { this.data = new Float32Array(0); this.n = 0; this.dirty = true; Object.assign(this, { width: 0.06, through: 0.35, min: 1.6, max: 5, casing: 0.6, scale: 1, top: 0 }, o); } // top: sets with a higher number are drawn over the others. through: strength where something is in front. min, max: thickness on screen, CSS pixels
  // A triangle underlay shares the lifetime, transform and depth passes
  // of its line batch. It is allocated only on the first coloured sector.
  fillMesh;
  triangles = false;
  fillVertex(p, c) {
    const f = this.fillMesh ||= new Batch();
    f.triangles = true;
    f.through = this.through;
    f.mark(p[0],p[1],p[2],0,0,0,c,2,0);
  }
  reset() { this.fillMesh?.reset(); this.n = 0; this.dirty = true; return this; }
  mark(ax, ay, az, bx, by, bz, c, kind, width) {
    const S = MARK.stride; if ((this.n + 1) * S > this.data.length) { const d = new Float32Array(Math.max(64 * S, this.data.length * 2)); d.set(this.data); this.data = d; }
    const d = this.data, o = this.n++ * S; d[o] = ax; d[o + 1] = ay; d[o + 2] = az; d[o + 3] = bx; d[o + 4] = by; d[o + 5] = bz; d[o + 6] = c[0]; d[o + 7] = c[1]; d[o + 8] = c[2]; d[o + 9] = c[3] ?? 1; d[o + 10] = kind; d[o + 11] = width ?? this.width; this.dirty = true;
  }
  arrow(x, y, z, u, v, w, c, width) { const s = this.scale; this.mark(x, y, z, x + s * u, y + s * v, z + s * w, c, 1, width); } // the head is exactly at + scale * v
  // A negative kind carries the end colour for an unoutlined gradient.
  // RGB8 fits exactly in one float. Keep the ordinary mark stride and pass.
  line(ax, ay, az, bx, by, bz, c, width, end) {
    let kind=0;
    if(end){
      const byte=i=>Math.round(255*Math.max(0,Math.min(1,end[i])));
      kind=-(1+byte(0)*65536+byte(1)*256+byte(2));
    }
    this.mark(ax,ay,az,bx,by,bz,c,kind,this.fine ? .42*(width ?? this.width) : width);
  }
  dot(x, y, z, c, width) { this.mark(x, y, z, x, y, z, c, 0, width); }
}
export const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
// Heights that are followed without their shaking: a place on the water goes up and down with the wave, but not with every lump that runs under it. It knows where each is going, so on a steadily rising face it does not lag. The first look, a pause, a jump in time and a step to another sheet of water give the plain answer.
export class Steady {
  constructor(n) { this.y = new Float64Array(n).fill(NaN); this.v = new Float64Array(n); this.id = new Float64Array(n); this.t = NaN; this.dt = 0; }
  at(t) { const d = t - this.t; this.dt = d > 0 && d < 0.12 ? d : 0; if (t !== this.t && !this.dt) this.y.fill(NaN); this.t = t; return this; } // once a frame, before the heights
  of(i, id, y, far) { const was = this.y[i], dt = this.dt; if (!dt) { if (was !== was || this.id[i] !== id) { this.y[i] = y; this.v[i] = 0; this.id[i] = id; } return this.y[i]; } const go = was + this.v[i] * dt, r = y - go; if (was !== was || this.id[i] !== id || Math.abs(r) > far) { this.y[i] = y; this.v[i] = 0; this.id[i] = id; return y; } const k = 1 - Math.exp(-dt / 0.045), g = k * k / (2 - k); this.v[i] += g * r / dt; return this.y[i] = go + k * r; }
}
const MARK_VS = `#version 300 es
precision highp float;layout(location=0)in vec4 aA;layout(location=1)in vec4 aB;layout(location=2)in vec4 aC; // ax ay az bx | by bz r g | b a kind width
uniform mat4 uVP;uniform vec4 uPx;uniform vec4 uLim; // half canvas in pixels, pixels per CSS pixel, focal length in pixels | least and greatest thickness, depth of the eye, stroke limit
out vec2 vQ;flat out vec4 vM;out vec4 vC;flat out vec3 vEnd;
void main(){
 vec4 A=uVP*vec4(aA.xyz,1),B=uVP*vec4(aA.w,aB.xy,1);const float N=.05;float head=aC.z;vEnd=vec3(0);vC=vec4(aB.zw,aC.xy);vQ=vec2(0);vM=vec4(0);gl_Position=vec4(2,2,2,1);
 if(head>1.5){gl_Position=A;vM.y=-1.;return;}
 if(A.w<N&&B.w<N)return;if(A.w<N)A=mix(B,A,(B.w-N)/(B.w-A.w));else if(B.w<N){B=mix(A,B,(A.w-N)/(A.w-B.w));head=0.;} // cut at the eye, and then without a head
 vec2 a=A.xy/A.w*uPx.xy,b=B.xy/B.w*uPx.xy,d=b-a;float len=length(d);d=len>.01?d/len:vec2(1,0);
 // The shaft follows the same thin rule as a line. The head keeps
 // its original size for direction. End-on dots have no shaft.
 float width=aC.w*uPx.w/(.5*(A.w+B.w))/uPx.z;
 float full=.5*uPx.z*clamp(width,uLim.x,uLim.y);
 bool shaft=aC.z>.5&&len>.01&&uLim.w<uLim.y;
 float r=len>.01?.5*uPx.z*clamp(shaft?.42*width:width,uLim.x,uLim.w):full;
 float H=min(7.*full,.55*len),R=head>.5?max(full,.42*H):r,pad=R+2.5*uPx.z;
 vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);float s=mix(-pad,len+pad,c.x),q=(c.y*2.-1.)*pad;vQ=vec2(s,q);vM=vec4(len,r,head>.5?H:0.,R);
 if(aC.z<0.){
  float code=-1.-aC.z;
  vEnd=mod(floor(code/vec3(65536.,256.,1.)),256.)/255.;
  vM.w=-R;
 }
 float k=1.5*pad/uPx.w;k/=1.-k; // drawn nearer by its own thickness, or a sloping surface would hide half of it
 gl_Position=vec4((a+d*s+vec2(-d.y,d.x)*q)/uPx.xy,mix((A.z+k*uLim.z)/A.w,(B.z+k*uLim.z)/B.w,len>.01?clamp(s/len,0.,1.):0.),1);}`;
const MARK_FS = `#version 300 es
precision highp float;in vec2 vQ;flat in vec4 vM;in vec4 vC;flat in vec3 vEnd;uniform vec2 uA;uniform float uP;out vec4 o; // strength, dark rim | pixels per CSS pixel
void main(){
 if(vM.y<0.){float a=vC.a*uA.x;o=vec4(vC.rgb*a,a);return;}
 float L=vM.x,r=vM.y,H=vM.z,R=vM.w,y=abs(vQ.y),e=max(0.,L-.7*H),d=length(vec2(vQ.x-clamp(vQ.x,0.,e),y))-r;
 if(R<0.){
  float a=clamp(.5-d,0.,1.)*vC.a*uA.x;
  o=vec4(mix(vC.rgb,vEnd,clamp(vQ.x/max(L,.001),0.,1.))*a,a);return;
 }
 if(H>0.)d=min(d,max(((vQ.x-L)*R+y*H)/length(vec2(R,H)),L-H-vQ.x));
 float k=clamp(.5-d,0.,1.),rim=clamp(.5-(d-1.1*uP),0.,1.)*uA.y,a=(k+(1.-k)*rim)*vC.a*uA.x;if(a<.004)discard;o=vec4(mix(vec3(.02,.05,.07),vC.rgb,k/(k+(1.-k)*rim+1e-5))*a,a);}`;
// Everything between the eye and the scene drawn a little nearer than it is, along the line of sight, so that marks lying on a surface win against it. Places on screen do not change.
export function nearer(vp, eye, s) { const m = new Float32Array(vp), k = 1 - s; for (let r = 0; r < 4; r++) { const e = vp[r] * eye[0] + vp[4 + r] * eye[1] + vp[8 + r] * eye[2]; for (let c = 0; c < 3; c++) m[c * 4 + r] *= s; m[12 + r] = vp[12 + r] + k * e; } return m; }

export class Draw {
  constructor(engine) { this.engine = engine; this.sets = new Map(); this.calls = 0; this.marks = 0; }
  arrows(list, o = {}) { const b = this.fill(o); for (const a of list) { const c = colorOf(a.color || o.color), k = a.scale ?? 1; b.arrow(...a.at, a.v[0] * k, a.v[1] * k, a.v[2] * k, c, a.width); } return b; }
  lines(list, o = {}) { const b = this.fill({ name: 'lines', ...o }); for (const a of list) b.line(...a.from, ...a.to, colorOf(a.color || o.color), a.width); return b; }
  points(list, o = {}) { const b = this.fill({ name: 'points', ...o }); for (const a of list) b.dot(...a.at, colorOf(a.color || o.color), a.size); return b; }
  fill({ name = 'arrows', color, ...o }) { return this.batch(name, { scale: 1, ...o }).reset(); }
  batch(name, o) { let b = this.sets.get(name); if (!b) this.sets.set(name, b = new Batch()); return Object.assign(b, o); }
  clear(name) { for (const [k, b] of this.sets) if (name === undefined || k === name) { for (const q of [b.fillMesh,b]) if (q?.vao) { this.engine.gl.deleteVertexArray(q.vao); this.engine.gl.deleteBuffer(q.buf); } this.sets.delete(k); } }
  // Called by the engine at the end of a frame.
  frame(e, t, cam, vp) {
    this.calls = this.marks = 0; const gl = e.gl, list = [...this.sets.values()].filter(b => b.n); if (!list.length) return; list.sort((a, b) => a.top - b.top);
    const P = this.program ||= e.program(MARK_VS, MARK_FS, []), W = e.canvas.width, H = e.canvas.height, dpr = W / (e.canvas.clientWidth || W); gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, nearer(vp, cam.eye, 0.995)); const z0 = vp[2] * cam.eye[0] + vp[6] * cam.eye[1] + vp[10] * cam.eye[2] + vp[14];
    gl.uniform4f(P.u.uPx, W / 2, H / 2, dpr, H / 2 / Math.tan(cam.fov * Math.PI / 360)); gl.uniform1f(P.u.uP, dpr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const draw = b => {
      if (!b.vao) { b.vao = gl.createVertexArray(); b.buf = gl.createBuffer(); b.size = 0; gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, MARK.stride * 4, i * 16); gl.vertexAttribDivisor(i, b.triangles ? 0 : 1); } }
      gl.bindVertexArray(b.vao); if (b.dirty) { gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); if (b.size !== b.data.length) { gl.bufferData(gl.ARRAY_BUFFER, b.data.byteLength, gl.DYNAMIC_DRAW); b.size = b.data.length; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.n * MARK.stride); b.dirty = false; }
      gl.uniform4f(P.u.uLim, b.min, b.max, z0, b.fine ? 2.15 : b.max); const pass = (f, k) => { if (!(k > 0)) return; gl.depthFunc(f); gl.uniform2f(P.u.uA, k, b.casing); if (b.triangles) gl.drawArrays(gl.TRIANGLES, 0, b.n); else gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); this.calls++; }; pass(gl.GREATER, b.through); pass(gl.LEQUAL, 1); this.marks += b.n; // first the part that is inside or behind the water, fainter
    };
    for (const b of list) {
      if (b.fillMesh?.n) { gl.disable(gl.CULL_FACE); draw(b.fillMesh); }
      draw(b);
    }
    gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
}
