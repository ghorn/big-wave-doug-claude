// The boat's wave in the picture: the water of src/open.glsl.js with the table of src/waketable.js added at the corners of the mesh and in every pixel. A program of its own, so that the other places keep theirs, letter for letter.
import { shadedVS, shadedFS } from './clouds.glsl.js'; import { OPEN_VS, OPEN_FS } from './open.glsl.js'; import { GROWS } from './wake.js'; import { wakeTable } from './waketable.js';
// ---- the same on the GPU ----
const n = v => Number.isInteger(v) ? v + '.0' : String(+v.toFixed(5)), grid = g => `(vec2(q.y-(${n(g.z)}),q.x-(${n(g.x)}))/${n(g.d)}+.5)/vec2(${n(g.nz)},${n(g.nx)})`;
export const wakeGlsl = T => `
uniform highp sampler2D uKna,uKnb,uKfa,uKfb;uniform vec4 uKb,uKc,uKq;uniform float uKy; // near and far, A and B | transom x z from the origin, cos and sin of the heading | side, height, half the way made, time | how the hull lies (0: not told), and how high its keel is at the transom
vec2 inBoat(vec2 X){vec2 d=X-uKb.xy;return vec2(dot(d,uKb.zw),uKc.x*(d.y*uKb.z-d.x*uKb.w));}
bool aboard(vec3 P){vec2 p=P.xz,h=inBoat(p);if(h.x<0.||h.x>7.||abs(h.y)>1.4)return false;
 if(uKq.w!=0.){vec3 d=vec3(p.x-uKb.x,P.y-uKy,p.y-uKb.y);d+=2.*cross(-uKq.xyz,cross(-uKq.xyz,d)+uKq.w*d);float x=d.x,z=abs(d.z),W=1.25*(x<3.4?1.-.05*pow((3.4-x)/3.4,2.):pow(max(.0004,1.-pow((x-3.4)/3.5,3.4)),.55)),K=.95*pow(max(0.,(x-3.6)/3.3),2.4),C=.30+.62*pow(max(0.,(x-2.4)/4.5),1.9);return x>.02&&x<6.88&&z<W-.02&&d.y>mix(K,C,min(1.,z/(W*.9)))+.015&&d.y<1.7;} // above the bottom and between the sides, by the lines of the hull (BOTTOM in src/play/boat.js); under a lifted bow there is water
 float u=max(0.,(h.x-3.8)/1.75);return h.x>.05&&u<1.&&abs(h.y)<1.10*sqrt(1.-u*u);} // inside the hull, where no water is; without knowing how it lies
float swell_(float x){float u=clamp((x+uKc.z-(${n(GROWS[0])}))/${n(GROWS[1] - GROWS[0])},0.,1.);return uKc.y*u*u*(3.-2.*u);}
vec3 wakeUp(vec2 X){vec2 q=inBoat(X);vec4 a=(textureLod(uKfa,${grid(T.far)},0.)+textureLod(uKna,${grid(T.near)},0.))*swell_(q.x);vec2 e=uKc.x*vec2(-uKb.w,uKb.z),h=a.x*uKb.zw+a.z*e;return vec3(h.x,a.y,h.y);}
void wakeLean(vec2 X,vec2 qa,vec2 qb,inout vec3 P,inout vec3 Q){vec2 q=inBoat(X);float w=swell_(q.x),l=max(0.,log2(max(length(qa),length(qb)*.5)/${n(T.far.d)}));if(w<=0.)return;vec2 u=${grid(T.far)},v=${grid(T.near)};float far=textureLod(uKfa,u,l).w,nl=max(0.,log2(max(length(qa),length(qb)*.5)/${n(T.near.d)}));
 float ee=w*(far+textureLod(uKna,v,nl).w);vec4 b=w*(textureLod(uKfb,u,l)+textureLod(uKnb,v,nl));vec2 a=uKb.zw,e=uKc.x*vec2(-uKb.w,uKb.z);
 float zx=b.x*a.x*a.y+b.z*(a.x*e.y+a.y*e.x)+ee*e.x*e.y;P+=vec3(b.x*a.x*a.x+2.*b.z*a.x*e.x+ee*e.x*e.x,b.y*a.x+b.w*e.x,zx);Q+=vec3(zx,b.y*a.y+b.w*e.y,b.x*a.y*a.y+2.*b.z*a.y*e.y+ee*e.y*e.y);}
`;
export const wakeFoamGlsl = T => `uniform sampler2D uKw;
float wkh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float wkn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(wkh(i),wkh(i+vec2(1,0)),f.x),mix(wkh(i+vec2(0,1)),wkh(i+vec2(1,1)),f.x),f.y);}
// What screw and transom churn up: lumps that well up and sink again, white behind the boat, then torn to lace; and the air beaten into the water, which makes it pale for a long way. Its edges are eddies, no lines. All by eye.
void churn(vec2 X,vec2 q,float px,inout float D,inout float hot,inout vec3 c,vec3 light){float back=-q.x;if(back<-.2||back>70.||abs(q.y)>5.)return;float t=uKc.w,k=uKc.y*step(back,uKc.z*2.),a=wkn(X*.9+vec2(t*.21,-t*.17)),b=wkn(X*2.3+vec2(-t*.55,t*.43)+a*1.7),e=px>.5?.5:wkn(X*6.1+vec2(t*.8,t*.6)+b*2.),y=abs(q.y+(a-.5)*min(.35+.05*back,1.4)),wide=1.0+.16*sqrt(max(0.,back))+.012*back,in_=ss(wide+.25,wide-.55,y)*ss(-.2,.15,back)*min(k,1.);
 float lump=.45*b+.35*e+.2*a,young=exp(-back/6.);D=max(D*mix(1.,.62+.76*b,in_*(1.-.6*young)),in_*young*.96);hot=max(hot,in_*young*ss(.62-.30*young,.80-.22*young,lump)*.95);c=mix(c,(uScat*1.5+vec3(.07,.11,.115))*light,in_*(.62*exp(-back/9.)+.26*exp(-back/40.))*(.55+.9*a));}
void wakeFoam(vec2 X,vec2 rip,float px,inout float D,inout float hot,inout float fresh,inout vec3 c,vec3 light){vec2 q=inBoat(X+rip);if(uKc.y<=0.||q.x>6.||q.x<${n(T.foam.x)})return;float w=uKc.y*step(-uKc.z*2.,q.x);vec2 f=texture(uKw,${grid(T.foam)}).rg*w;D=max(D,f.r);hot=max(hot,f.g);fresh=max(fresh,exp(min(q.x,0.)/9.)*step(.05,f.r));churn(X,q,px,D,hot,c,light);}
`;

const put = (s, at, by) => { if (s.split(at).length !== 2) throw new Error('src/open.glsl.js has changed, the boat\'s wave no longer fits in: ' + at); return s.replace(at, () => by); };
export const wakeShaders = T => { const G = wakeGlsl(T), VS = put(put(OPEN_VS, 'void main()', G + 'void main()'), '+heave(vX,uMf.w*(r+uMe.w));', '+heave(vX,uMf.w*(r+uMe.w))+wakeUp(vX);');
  const FS = put(put(put(OPEN_FS, 'void main(){\n', G + wakeFoamGlsl(T) + 'void main(){if(aboard(vPos))discard;\n'), 'dist),P,Q,lost);', 'dist),P,Q,lost);wakeLean(vX,qa,qb,P,Q);'), ' vec4 f1=vec4(.5,.72,0,.72)', ' wakeFoam(vX,.35*rip,lat*6.,D,hot,fresh,c,vec3(light));\n vec4 f1=vec4(.5,.72,0,.72)');
  return [shadedVS(VS, 'vPos.xz'), shadedFS(FS)]; };
export class WakeView {
  constructor(engine) { this.e = engine; const T = this.T = wakeTable(), gl = engine.gl, make = (g, data, kind) => { const t = gl.createTexture(), [inner, form, type] = kind; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(g.nx, g.nz))), inner, g.nz, g.nx); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, g.nz, g.nx, form, type, data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [['MIN_FILTER', gl.LINEAR_MIPMAP_LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); return t; };
    const F16 = [gl.RGBA16F, gl.RGBA, gl.FLOAT]; this.tex = [['uKna', make(T.near, T.near.A, F16)], ['uKnb', make(T.near, T.near.B, F16)], ['uKfa', make(T.far, T.far.A, F16)], ['uKfb', make(T.far, T.far.B, F16)], ['uKw', make(T.foam, T.foam.data, [gl.RG8, gl.RG, gl.UNSIGNED_BYTE])]]; }
  get water() { const [vs, fs] = this.shaders ||= wakeShaders(this.T); return this.e.variant('open wake', vs, fs, ['aG']); }
  // ox, oz: the origin of the picture; unit: the first of five free places for textures
  bind(u, F, t, ox, oz, unit) { const gl = this.e.gl, b = F.boat(t); this.tex.forEach(([n, x], i) => { if (!u[n]) return; gl.activeTexture(gl.TEXTURE0 + unit + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[n], unit + i); }); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(u.uKb, b.x - ox, b.z - oz, F.run.c, F.run.s); gl.uniform4f(u.uKc, F.side, b.A * F.load, b.S / 2, t % 997); const L = F.lies; if (L) { gl.uniform4fv(u.uKq, L.q); gl.uniform1f(u.uKy, L.p[1]); } else gl.uniform4f(u.uKq, 0, 0, 0, 0); }
}
