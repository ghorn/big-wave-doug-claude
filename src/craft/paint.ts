// What is painted on a craft, for each rider his own: sail, gennaker, hull and stern, in the colours of his boards and with the same drawing (wing.js, motifs.js, prints.js). It is drawn in the shader; the only picture is a small one with the number and the name.
//   const art = artOf(rider); solid.patch(rows, { c: art ? p => [a, b, c] : '#eee', art: ON.hull }); createMesh(gl, solid, { art }) and draw(view, { ..., print: man.print })
// A patch tells for each point its place in the painting instead of a colour:
//   sail, jib, kite: across and up, in radii of the drawing from its middle, and the share of the height; hull: m along from the middle, share of the height from keel to edge, m across; deck: m along, m across, 0 plain, 1 to stand on, 2 the floor; stern: across and up, -1 to 1
import { COLOURS } from '../play/wing.js'; import { MOTIF } from '../play/motifs.js'; import { DRAWN } from '../play/belgian.js'; import { paintCode } from '../play/body.js';
export const ON = { sail: 1, jib: 2, kite: 3, hull: 4, deck: 5, stern: 6 };
// In each: c, the colour so far; INK, FIELD, STRIPE, BONE of the rider; BAND(a, b, x): 1 from a to b, softened over a pixel; DRAW(v): his drawing; PRINT(u): the cloth of his shirt; WORD(q, line): 1 in the letters, line 0 the number, 1 the name
// sail: v and h; kite: v and h; hull: x, h and z; deck: x, z, where he stands on it
const PLAIN = {
  sail: 'c=mix(c,FIELD,step(.70,h));c=mix(c,INK,BAND(.675,.70,h));c=mix(c,STRIPE,BAND(.655,.668,h));DRAW(v);',
  kite: 'c=mix(FIELD,BONE,BAND(.50,.56,h));c=mix(c,INK,step(.56,h));DRAW(v);',
  hull: 'c=mix(BONE,FIELD,step(.60,h));c=mix(c,INK,BAND(.50,.60,h));', deck: '',
};
const LOOK: Record<string, { number: string; name: string; sail?: string; kite?: string; hull?: string; deck?: string }> = {
  // his shirt: along both sides of the hull and over the whole big sail; the flower in a dark round, as on his boards
  doug: { number: '64', name: 'PLAN B',
    sail: 'c=mix(c,FIELD,step(.70,h));c=mix(c,INK,BAND(.675,.70,h));c=mix(c,STRIPE,BAND(.655,.668,h));c=mix(c,INK,step(h,.055));c=mix(c,STRIPE,BAND(.066,.078,h));{float R=length(v);c=mix(c,INK,BAND(-1.,1.22,R));c=mix(c,STRIPE,BAND(1.10,1.15,R));if(R<1.08)DRAW(v*1.02);}',
    kite: 'c=PRINT(v*.62);c=mix(c,INK,step(.90,h));c=mix(c,STRIPE,BAND(.885,.90,h));',
    hull: 'float g=.44+.10*ss(.4,2.2,x);c=mix(BONE,PRINT(vec2(x,.42*h+.3)*1.15),step(g,h));c=mix(c,INK,BAND(g-.07,g,h));c=mix(c,STRIPE,BAND(g-.10,g-.07,h));' },
  // the flag, slanted, from the bow aft; a sausage roll on the big sail; a waffle to stand on
  thomas: { number: '32', name: 'EXTRA MAYO',
    sail: 'float s=h+.030*v.x;c=mix(c,#c4101f,step(.70,s));c=mix(c,#f2b70a,step(.79,s));c=mix(c,#17181c,step(.88,s));c=mix(c,INK,step(h,.055));c=mix(c,#f2b70a,BAND(.066,.078,h));{float R=length(v);c=mix(c,INK,BAND(-1.,1.22,R));c=mix(c,#f2b70a,BAND(1.10,1.15,R));if(R<1.08)DRAW(v*1.06);}',
    kite: 'c=mix(#17181c,#f2b70a,step(-.75,v.x));c=mix(c,#c4101f,step(.85,v.x));{vec2 w=v;v=(v-vec2(.05,0.))/.92;float K=fwidth(v.y)+1e-5;' + DRAWN.roll + 'v=w;}',
    hull: 'float s=x-.55*h;c=mix(#c4101f,#f2b70a,step(-.35,s));c=mix(c,#17181c,step(.75,s));c=mix(BONE,c,step(.34,h));c=mix(c,INK,BAND(.30,.34,h));',
    deck: 'vec2 g=abs(fract(vec2(x+z,x-z)/.13)-.5);float m=max(g.x,g.y);c=mix(#a5641f,#e2a64c,ss(.28,.42,m));' },
};
export const artOf = (rider: string | undefined) => rider && MOTIF[rider] && COLOURS[rider] ? rider : null, wordsOf = (rider: string) => [LOOK[rider]?.number || '', LOOK[rider]?.name || ''];
// Shader text: vec3 painted(vec3 a, int on, bool front), and what it needs. front: from the other side drawing and letters would stand mirrored
export function artCode(rider: string) {
  const C = COLOURS[rider], L = { ...PLAIN, ...LOOK[rider] };
  return paintCode(`uniform sampler2D uPrint,uWords;
#define ss smoothstep
#define IN(d) ss(K,-K,d)
#define PRINT(u) texture(uPrint,u).rgb
#define DRAW(v) motif(v,fwidth((v).y)+1e-5,c)
const vec3 INK=${C[0]},FIELD=${C[1]},STRIPE=${C[2]},BONE=${C[3]};
float BAND(float a,float b,float x){float e=fwidth(x)*.7+1e-5;return ss(a-e,a+e,x)*(1.-ss(b-e,b+e,x));}
float cap(vec2 v,vec2 a,vec2 b,float r,float q){vec2 d=b-a;float h=clamp(dot(v-a,d)/dot(d,d),0.,1.);return length(v-a-d*h)-mix(r,q,h);}
void motif(vec2 v,float K,inout vec3 c){if(dot(v,v)>3.2)return;${MOTIF[rider]}}
float WORD(vec2 q,float line){vec2 u=vec2(.5+.5*q.x,.25-.25*q.y+.5*line);float a=texture(uWords,u).r;return abs(q.x)<1.&&abs(q.y)<1.?a:0.;}
vec3 painted(vec3 a,int on,bool front){vec3 c=BONE;float side=front?-1.:1.;
 if(on==${ON.sail}){vec2 v=vec2(a.x*side,a.y);float h=a.z;c=mix(BONE,vec3(1),.35);${L.sail}c=mix(c,INK,WORD((v-vec2(0.,-1.75))/vec2(1.0,.5),0.));}
 else if(on==${ON.jib}){float h=a.z;c=mix(BONE,vec3(1),.35);c=mix(c,FIELD,step(.80,h));c=mix(c,INK,BAND(.775,.80,h));}
 else if(on==${ON.kite}){vec2 v=vec2(a.x*side,a.y);float h=a.z;${L.kite}}
 else if(on==${ON.hull}){float x=a.x,h=a.y,z=a.z;${L.hull}}
 else if(on==${ON.deck}){float x=a.x,z=a.y;if(a.z>1.5)c=vec3(.58,.60,.58);else if(a.z<.5)c=mix(BONE,vec3(1),.35);else{c=vec3(.045);${L.deck}}}
 else{vec2 q=a.xy;c=mix(BONE,INK,WORD(q/vec2(.92,.62),1.));}
 return c;}
`); }
// The number over the name, white on black, 256 x 128. A name is two words: the rudder hangs between them
export function words(gl: WebGL2RenderingContext, rider: string) { const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 256; c.height = 128; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const [number, name] = wordsOf(rider), two = name.split(' '), size = (list: string[], wide: number) => { let n = 58; do x.font = `900 ${n -= 2}px system-ui, "Helvetica Neue", Arial, sans-serif`; while (list.some(w => x.measureText(w).width > wide) && n > 12); }; size([number], 236); x.fillText(number, 128, 34); size(two, 104); two.forEach((w, i) => x.fillText(w, 62 + 132 * i, 98));
  const t = gl.createTexture(), unit = gl.getParameter(gl.ACTIVE_TEXTURE); gl.activeTexture(gl.TEXTURE0); const was = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, was); gl.activeTexture(unit); return t; }
