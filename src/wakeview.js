// The boat's wave in the picture: the water of src/open.glsl.js with the table of src/waketable.js added at the corners of the mesh and in every pixel. A program of its own, so that the other places keep theirs, letter for letter.
import { shadedVS, shadedFS } from './clouds.glsl.js'; import { OPEN_VS, OPEN_FS } from './open.glsl.js'; import { GROWS } from './wake.js'; import { wakeTable } from './waketable.js';
// ---- the same on the GPU ----
const n = v => Number.isInteger(v) ? v + '.0' : String(+v.toFixed(5)), grid = g => `(vec2(q.y-(${n(g.z)}),q.x-(${n(g.x)}))/${n(g.d)}+.5)/vec2(${n(g.nz)},${n(g.nx)})`;
export const wakeGlsl = T => `
uniform highp sampler2D uKna,uKnb,uKfa,uKfb;uniform vec4 uKb,uKc; // near and far, A and B | transom x z from the origin, cos and sin of the heading | side, height, half the way made
vec2 inBoat(vec2 X){vec2 d=X-uKb.xy;return vec2(dot(d,uKb.zw),uKc.x*(d.y*uKb.z-d.x*uKb.w));}
bool aboard(vec2 p){vec2 h=inBoat(p);float u=max(0.,(h.x-3.8)/1.75);return h.x>.05&&u<1.&&abs(h.y)<1.10*sqrt(1.-u*u);} // inside the hull, where no water is
float swell_(float x){float u=clamp((x+uKc.z-(${n(GROWS[0])}))/${n(GROWS[1] - GROWS[0])},0.,1.);return uKc.y*u*u*(3.-2.*u);}
vec3 wakeUp(vec2 X){vec2 q=inBoat(X);vec4 a=(textureLod(uKfa,${grid(T.far)},0.)+textureLod(uKna,${grid(T.near)},0.))*swell_(q.x);vec2 e=uKc.x*vec2(-uKb.w,uKb.z),h=a.x*uKb.zw+a.z*e;return vec3(h.x,a.y,h.y);}
void wakeLean(vec2 X,vec2 qa,vec2 qb,inout vec3 P,inout vec3 Q){vec2 q=inBoat(X);float w=swell_(q.x),l=max(0.,log2(max(length(qa),length(qb)*.5)/${n(T.far.d)}));if(w<=0.)return;vec2 u=${grid(T.far)},v=${grid(T.near)};float far=textureLod(uKfa,u,l).w,nl=max(0.,log2(max(length(qa),length(qb)*.5)/${n(T.near.d)}));
 float ee=w*(far+textureLod(uKna,v,nl).w);vec4 b=w*(textureLod(uKfb,u,l)+textureLod(uKnb,v,nl));vec2 a=uKb.zw,e=uKc.x*vec2(-uKb.w,uKb.z);
 float zx=b.x*a.x*a.y+b.z*(a.x*e.y+a.y*e.x)+ee*e.x*e.y;P+=vec3(b.x*a.x*a.x+2.*b.z*a.x*e.x+ee*e.x*e.x,b.y*a.x+b.w*e.x,zx);Q+=vec3(zx,b.y*a.y+b.w*e.y,b.x*a.y*a.y+2.*b.z*a.y*e.y+ee*e.y*e.y);}
`;
export const wakeFoamGlsl = T => `uniform sampler2D uKw;
void wakeFoam(vec2 X,vec2 rip,inout float D,inout float hot,inout float fresh){vec2 q=inBoat(X+rip);if(uKc.y<=0.||q.x>1.5||q.x<${n(T.foam.x)})return;float w=uKc.y*step(-uKc.z*2.,q.x);vec2 f=texture(uKw,${grid(T.foam)}).rg*w;D=max(D,f.r);hot=max(hot,f.g);fresh=max(fresh,exp(q.x/9.)*step(.05,f.r));}
`;

const put = (s, at, by) => { if (s.split(at).length !== 2) throw new Error('src/open.glsl.js has changed, the boat\'s wave no longer fits in: ' + at); return s.replace(at, () => by); };
export const wakeShaders = T => { const G = wakeGlsl(T), VS = put(put(OPEN_VS, 'void main()', G + 'void main()'), '+heave(vX,uMf.w*(r+uMe.w));', '+heave(vX,uMf.w*(r+uMe.w))+wakeUp(vX);');
  const FS = put(put(put(OPEN_FS, 'void main(){\n', G + wakeFoamGlsl(T) + 'void main(){if(aboard(vPos.xz))discard;\n'), 'dist),P,Q,lost);', 'dist),P,Q,lost);wakeLean(vX,qa,qb,P,Q);'), ' vec4 f1=vec4(.5,.72,0,.72)', ' wakeFoam(vX,.35*rip,D,hot,fresh);\n vec4 f1=vec4(.5,.72,0,.72)');
  return [shadedVS(VS, 'vPos.xz'), shadedFS(FS)]; };
export class WakeView {
  constructor(engine) { this.e = engine; const T = this.T = wakeTable(), gl = engine.gl, make = (g, data, kind) => { const t = gl.createTexture(), [inner, form, type] = kind; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(g.nx, g.nz))), inner, g.nz, g.nx); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, g.nz, g.nx, form, type, data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [['MIN_FILTER', gl.LINEAR_MIPMAP_LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); return t; };
    const F16 = [gl.RGBA16F, gl.RGBA, gl.FLOAT]; this.tex = [['uKna', make(T.near, T.near.A, F16)], ['uKnb', make(T.near, T.near.B, F16)], ['uKfa', make(T.far, T.far.A, F16)], ['uKfb', make(T.far, T.far.B, F16)], ['uKw', make(T.foam, T.foam.data, [gl.RG8, gl.RG, gl.UNSIGNED_BYTE])]]; }
  get water() { const [vs, fs] = this.shaders ||= wakeShaders(this.T); return this.e.variant('open wake', vs, fs, ['aG']); }
  // ox, oz: the origin of the picture; unit: the first of five free places for textures
  bind(u, F, t, ox, oz, unit) { const gl = this.e.gl, b = F.boat(t); this.tex.forEach(([n, x], i) => { if (!u[n]) return; gl.activeTexture(gl.TEXTURE0 + unit + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[n], unit + i); }); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(u.uKb, b.x - ox, b.z - oz, F.run.c, F.run.s); gl.uniform4f(u.uKc, F.side, b.A * F.load, b.S / 2, 0); }
}
