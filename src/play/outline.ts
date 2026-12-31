// The hand wing as others need to know it: its size, its outline, and the shade it throws. wing.js draws it, marks.js lays its shadow on the water, body.js and boards.js on the rider and his board.
export const HALF = 1.725, AREA = 5, X0 = 0.97, X1 = -1.06; // half the span; where the leading edge tube and the cloth end on the strut
import type { Uniforms } from '../draw.js';
// The sail as others see it: where it is, how it is turned, its size and the colour of the light it lets through
export interface Shade { p: number[]; q: number[]; area?: number; tint?: number[] }
export const STRAP = [0.925, -0.16]; // the strap at the front that it hangs by when it flags: x and y in the wing's own axes, x to be scaled with its size
export const OUTLINE = `float lead(float a){return ${X0}-1.40*a*a*a;}float rise(float a){return .40*pow(a,1.7);}float bulk(float a){return .103-.067*pow(a,1.5);}float trail(float a){return ${X1}+.42*a+.10*sin(3.14159*a)+.19*pow(a,10.);}`;
// sail(a, d, k): the wing between a and the sun, both in its own axes, k its size: 0 behind it, 1 clear of it. It is no flat plate: its tips lie higher
export const SAIL = `${OUTLINE}
float sail(vec3 a,vec3 d,float k){float t=0.,q;vec3 h;for(int i=0;i<3;i++){h=a+d*t;q=min(1.,abs(h.z)/(k*${HALF}));t=(rise(q)+.10-a.y)/(abs(d.y)<.03?.03:d.y);}if(t<-.02)return 1.;h=a+d*t;q=abs(h.z)/(k*${HALF});float b=min(q,1.),f=1.4*3.*b*b/${HALF},g=(.42+.314*cos(3.14159*b))/${HALF},e=max(max((h.x-(lead(b)+bulk(b))*k)/sqrt(1.+f*f),(trail(b)*k-h.x)/sqrt(1.+g*g)),(q-1.)*k*${HALF}),r=.03+.06*max(t,0.);return smoothstep(-r,r,e);}`;
// veil(p, sun): what the cloth leaves of the sunlight at p, in the cloth's colour. Set it with setVeil(gl, u, view.sail)
export const VEIL = `uniform vec4 uVeilQ;uniform vec4 uVeilP;uniform vec3 uVeilC;${SAIL}
vec3 veil(vec3 p,vec3 sun){if(uVeilP.w<=0.)return vec3(1);vec3 o=p-uVeilP.xyz,a=o+2.*cross(-uVeilQ.xyz,cross(-uVeilQ.xyz,o)+uVeilQ.w*o),d=sun+2.*cross(-uVeilQ.xyz,cross(-uVeilQ.xyz,sun)+uVeilQ.w*sun);return mix(uVeilC,vec3(1),sail(a,d,uVeilP.w));}`;
export function setVeil(gl: WebGL2RenderingContext, u: Uniforms, sail: Shade | null | undefined) { if (!sail) return gl.uniform4f(u.uVeilP, 0, 0, 0, 0); const p = sail.p; gl.uniform4f(u.uVeilP, p[0], p[1], p[2], Math.sqrt((sail.area || AREA) / AREA)); gl.uniform4fv(u.uVeilQ, sail.q); gl.uniform3fv(u.uVeilC, sail.tint || [0.15, 0.15, 0.15]); }
