// What is painted on a craft, for each rider his own: sail, gennaker, hull and stern, in the colours of his boards and with the same drawing (wing.js, motifs.js, prints.js). It is drawn in the shader; the only picture is a small one with the number and the name.
//   const art = artOf(rider); solid.patch(rows, { c: art ? p => [a, b, c] : '#eee', art: ON.hull }); createMesh(gl, solid, { art }) and draw(view, { ..., print: man.print })
// A patch tells for each point its place in the painting instead of a colour:
//   sail, jib, kite: across and up, in radii of the drawing from its middle, and the share of the height; hull: m along from the middle, share of the height from keel to edge, m across; deck: m along, m across, 0 plain, 1 to stand on, 2 the floor; stern: across and up, -1 to 1; top (a kayak seen from above): as the hull
import { COLOURS } from '../play/wing.js'; import { MOTIF } from '../play/motifs.js'; import { paintCode } from '../play/body.js';
export const ON = { sail: 1, jib: 2, kite: 3, hull: 4, deck: 5, stern: 6, top: 7 };
// In each: c, the colour so far; INK, FIELD, STRIPE, BONE of the rider; STEP(a, x): 1 from a on; BAND(a, b, x): 1 from a to b, both softened over a pixel; DRAW(v): his drawing; PRINT(u): the cloth of his shirt; WORD(q, line): 1 in the letters, line 0 the number, 1 the name
// sail: v and h; kite: v and h; hull: x, h and z; deck: x, z, where he stands on it
const foot = (a, b) => `c=mix(c,${a},STEP(-.055,-h));c=mix(c,${b},BAND(.066,.078,h));`, head = 'c=mix(c,FIELD,STEP(.70,h));c=mix(c,INK,BAND(.675,.70,h));c=mix(c,STRIPE,BAND(.655,.668,h));' + foot('INK', 'STRIPE');
const round = (back, ring, k) => `{float R=length(v);c=mix(c,${back},STEP(-1.22,-R));c=mix(c,${ring},BAND(1.10,1.15,R));if(R<1.08)DRAW(v*${k});}`; // his drawing in a coloured round, k times smaller
const PLAIN = {
  sail: head + round('FIELD', 'BONE', '1.15'), kite: 'c=mix(FIELD,BONE,BAND(.50,.56,h));c=mix(c,INK,STEP(.56,h));DRAW(v);',
  hull: 'c=mix(BONE,FIELD,STEP(.60,h));c=mix(c,INK,BAND(.50,.60,h));', deck: '', jib: 'c=mix(c,FIELD,STEP(.80,h));c=mix(c,INK,BAND(.775,.80,h));',
};
// A bakery sign on the big blue spinnaker. All the marks share the cloth
// coordinates so the loaf bends with the sail, including on the other tack.
// Signed distances keep the narrow scoring crisp in a distant chase view.
const BAGUETTE = `
  vec2 U=vec2(.584,.812),D=vec2(-U.y,U.x),V=v-vec2(.12,.12);
  float x=dot(U,V),y=dot(D,V)+.07*x*x-.09;
  float R=length(V*vec2(1.,.92));
  float sw=v.y-.34*v.x-.03*v.x*v.x;
  c=mix(#0c2861,#205fb6,ss(-1.8,1.45,v.y));
  c=mix(c,#081d45,BAND(-.54,-.44,sw));
  c=mix(c,#e33038,BAND(-.43,-.09,sw));
  c=mix(c,#fff5d7,BAND(-.09,.15,sw));
  c=mix(c,#0b2651,BAND(.15,.45,sw));
  c=mix(c,#f9ca65,BAND(.49,.53,sw));
  c=mix(c,#ffebae,BAND(1.28,1.31,R));
  c=mix(c,#ffebae,STEP(-1.22,-R));
  c=mix(c,#071b38,STEP(-1.16,-R));
  c=mix(c,#cc3940,BAND(1.02,1.06,R));
  // Two compass sparks, clear of the flour cuts.
  vec2 S=abs(vec2(x-.12*sign(y),abs(y)-.776));
  float spark=S.x*S.y+.035*(S.x+S.y);
  c=mix(c,#ffdf84,STEP(-.006,-spark));
  // Rounded heels, a dark toasted edge, then the light along the crown.
  float t=x/1.39, taper=.36-.07*t*t;
  float loaf=length(vec2(max(0.,abs(x)-1.285),y))-taper;
  c=mix(c,#06152e,STEP(-.135,-loaf));
  c=mix(c,#fff1bf,STEP(-.083,-loaf));
  c=mix(c,#753016,STEP(-.037,-loaf));
  vec3 crust=mix(#b94a10,#ff991d,ss(-.34,-.12,y));
  crust=mix(crust,#ffcb48,ss(-.08,.23,y));
  c=mix(c,crust,STEP(0.,-loaf));
  c=mix(c,#ffefae,BAND(-.083,-.029,loaf)*STEP(.06,y));
  c=mix(c,#f87e0f,BAND(-.088,-.045,loaf)*STEP(.16,-y));
  // Five swept, almond-shaped scores with a lifted upper lip.
  float j=clamp(floor((x+.48*y)/.49+.5),-2.,2.);
  float z=y-.024+.022*j*j*.18;
  float u=x-.49*j+.61*z+.98*z*z;
  float nick=abs(u)+2.0*z*z-.112;
  c=mix(c,#a44213,STEP(-.022,-nick));
  c=mix(c,#fff5cf,STEP(.014,-nick)*STEP(-.077,u));
  c=mix(c,#ffce69,STEP(.058,-nick)*STEP(.0,-u));
`;
const LOOK = {
  // his shirt: along both sides of the hull and over the whole big sail; the flower in a dark round, as on his boards
  doug: { number: '64', name: 'PLAN B', sail: head + round('INK', 'STRIPE', '1.02'),
    kite: 'c=PRINT(v*.62);c=mix(c,INK,STEP(.90,h));c=mix(c,STRIPE,BAND(.885,.90,h));',
    hull: 'float g=.44+.10*ss(.4,2.2,x);c=mix(BONE,PRINT(vec2(x,.42*h+.3)*1.15),STEP(g,h));c=mix(c,INK,BAND(g-.07,g,h));c=mix(c,STRIPE,BAND(g-.10,g-.07,h));' },
  // long swells, one behind the other, and the whale going down in them
  laird: { number: '12', name: 'LUNCH LATER', sail: 'float s=h+.012*sin(v.x*3.2);c=mix(c,FIELD,STEP(.70,s));c=mix(c,INK,STEP(.79,s));c=mix(c,STRIPE,BAND(.672,.686,s));' + foot('INK', 'FIELD') + round('FIELD', 'STRIPE', '1.12'),
    kite: 'float s=h+.016*sin(v.x*2.3+h*9.);c=mix(BONE,FIELD,STEP(.20,s));c=mix(c,mix(FIELD,BONE,.45),BAND(.30,.335,s));c=mix(c,INK,STEP(.62,s));c=mix(c,FIELD,BAND(.68,.70,s));c=mix(c,STRIPE,BAND(.585,.60,s));DRAW((v-vec2(.05,-.05))*1.05);',
    hull: 'float s=h+.055*sin(x*4.6);c=mix(BONE,mix(FIELD,BONE,.45),STEP(.36,s));c=mix(c,FIELD,STEP(.50,s));c=mix(c,INK,STEP(.70,h+.045*sin(x*4.6+1.6)));',
    deck: 'c=mix(FIELD*.55,INK,STEP(.42,abs(fract(z/.11)-.5)));' },
  // his blue, and the sun going down behind it
  ryan: { number: '3', name: 'LOW TIDE', sail: head + round('FIELD', 'BONE', '1.08'),
    kite: 'vec2 w=v-vec2(.05,-.95);float a=atan(w.x,w.y)*2.8648;c=mix(FIELD,mix(FIELD,INK,.65),STEP(.25,abs(fract(a)-.5)));c=mix(c,STRIPE,STEP(-.055,-h));DRAW((v-vec2(.05,0.))*.95);',
    hull: 'c=mix(BONE,FIELD,STEP(.40,h));c=mix(c,STRIPE,BAND(.40,.46,h));float r=length(vec2(x-1.05,(h-.46)*.40));c=mix(c,STRIPE,STEP(-.17,-r)*STEP(.46,h));c=mix(c,BONE,BAND(.19,.205,r)*STEP(.46,h));c=mix(c,INK,STEP(.90,h));',
    deck: 'c=mix(#b99a63,#d9c08c,ss(.30,.10,length(fract(vec2(x,z+.5*floor(x/.06)*.06)/.06)-.5)));' },
  // The duck stays on the main. The spinnaker flies the baguette.
  fabriel: { number: '22', name: 'DUCK, PLEASE', sail: head + round('INK', 'BONE', '1.12'),
    kite: BAGUETTE,
    hull: 'c=mix(BONE,FIELD,STEP(.42,h));float q=fract(x/.62)-.5,r=length(vec2(q*.62,(h-1.02)*.42)),g=abs(fract(atan(q*.62,(1.02-h)*.42)*1.59155)-.5);c=mix(c,#dc4a08,STEP(-.235,-r));c=mix(c,#f6e6bc,STEP(-.215,-r));c=mix(c,#f08318,STEP(-.195,-r)*STEP(-.45,-g));c=mix(c,INK,BAND(.36,.42,h));' },
  // nothing thrown away: put together from what other boats left over, and stitched
  brent: { number: '13', name: 'SPARE PARTS', sail: head + round('FIELD', 'INK', '1.10'),
    kite: 'vec2 u=vec2(v.x*1.15+.5*floor(v.y*.95),v.y*.95),i=floor(u),f=abs(fract(u)-.5);float n=fract(sin(dot(i,vec2(12.99,78.23)))*437.58),m=max(f.x,f.y);c=n<.28?FIELD:n<.52?BONE:n<.74?STRIPE:n<.88?INK:mix(FIELD,BONE,.6);c=mix(c,mix(c,INK,.55),STEP(.485,m));float e=f.x>f.y?u.y:u.x;c=mix(c,n>.74&&n<.88?BONE:INK,BAND(.445,.458,m)*STEP(.25,abs(fract(e*11.)-.5)));',
    hull: 'float q=fract((x+.30*h)/.46);c=mix(BONE,INK,STEP(.40,h));c=mix(c,FIELD,BAND(.02,.50,q)*BAND(.52,.86,h));float a=x-.55;c=mix(c,STRIPE,BAND(0.,.62,a)*STEP(.40,h));c=mix(c,BONE,BAND(.03,.045,min(a,.62-a))*STEP(.25,abs(fract(h*9.)-.5))*STEP(.40,h));',
    deck: 'vec2 u=vec2(x+z,x-z)/.09,f=fract(u)-.5;bool o=mod(floor(u.x)+floor(u.y),2.)<.5;float d=length(f*(o?vec2(1.,3.2):vec2(3.2,1.)));c=mix(#3b4149,#6d757e,ss(.42,.34,d));' },
  // ice, broken along the edge; the water under it
  ella: { number: '0', name: 'NOT COLD', sail: 'float s=h+.05*(abs(fract(v.x*.85)-.5)-.25)+.02*(abs(fract(v.x*2.3+.3)-.5)-.25);c=mix(c,FIELD,STEP(.68,s));c=mix(c,INK,STEP(.82,s));c=mix(c,STRIPE,BAND(.655,.668,s));' + foot('INK', 'STRIPE') + round('INK', 'STRIPE', '1.15'),
    kite: 'vec2 w=v-vec2(.05,-1.6);float a=atan(w.x,w.y)*2.6,i=floor(a),n=fract(sin(i*12.9898+2.)*437.58),L=2.1+1.5*n,g=abs(fract(a)-.5);c=mix(INK,FIELD,ss(1.,0.,h)*.75);float e=length(w)+g*2.6;c=mix(c,mix(FIELD,BONE,ss(1.,2.8,length(w))),STEP(-L,-e));c=mix(c,fract(a)>.5?vec3(1):mix(BONE,STRIPE,.55*ss(.8,3.,length(w))),STEP(-L+.25,-e)*STEP(.25,length(w)));',
    hull: 'float s=h+.30*(abs(fract(x*1.35)-.5)-.25)+.14*(abs(fract(x*3.1+.2)-.5)-.25);c=mix(mix(BONE,vec3(1),.5),FIELD,STEP(.44,s));c=mix(c,INK,STEP(.70,s-.05));c=mix(c,STRIPE,BAND(.40,.44,s));',
    deck: 'vec2 u=vec2(x+.4*z,z)/.24,i=floor(u),f=fract(u);float n=fract(sin(dot(i,vec2(12.99,78.23)))*437.58);bool o=f.x+f.y>1.;c=mix(mix(INK,FIELD,.55),mix(FIELD,BONE,.5),n*(o?.7:.25)+.1);c=mix(c,BONE,STEP(-.03,-min(min(f.x,f.y),abs(f.x+f.y-1.)*.7))*.6);' },
  // a parasol, seen from below, and a towel to stand on
  savannah: { number: '50', name: 'MORE SHADE', sail: head + round('FIELD', 'STRIPE', '1.12'),
    kite: 'vec2 w=v-vec2(-.10,1.9);float a=atan(w.x,-w.y)*2.4+.5;c=mix(FIELD,BONE,STEP(.25,abs(fract(a)-.5)));c=mix(c,STRIPE,STEP(-.62,-length(w)));c=mix(c,INK,BAND(.62,.68,length(w)));c=mix(c,STRIPE,STEP(-.05,-h));DRAW((v-vec2(.05,-.55))*.95);',
    hull: 'float g=.52-.05*abs(sin(x*4.2));c=mix(BONE,FIELD,STEP(g,h));c=mix(c,STRIPE,BAND(g-.09,g,h));c=mix(c,INK,STEP(.90,h));',
    deck: 'float q=fract(x/.34);c=mix(FIELD*.85,BONE,STEP(.55,q));c=mix(c,STRIPE,BAND(.42,.50,q));' },
  // the flag, slanted, from the bow aft; a sausage roll on the big sail; a waffle to stand on
  thomas: { number: '32', name: 'EXTRA MAYO',
    sail: 'float s=h+.030*v.x;c=mix(c,#c4101f,STEP(.70,s));c=mix(c,#f2b70a,STEP(.79,s));c=mix(c,#17181c,STEP(.88,s));' + foot('INK', '#f2b70a') + 'DRAW(v*1.08);',
    kite: 'c=mix(#17181c,#f2b70a,STEP(-.75,v.x));c=mix(c,#c4101f,STEP(.85,v.x));DRAW(v*1.03);',
    hull: 'float s=x-.55*h;c=mix(#c4101f,#f2b70a,STEP(-.35,s));c=mix(c,#17181c,STEP(.75,s));c=mix(BONE,c,STEP(.34,h));c=mix(c,INK,BAND(.30,.34,h));',
    deck: 'vec2 g=abs(fract(vec2(x+z,x-z)/.13)-.5);float m=max(g.x,g.y);c=mix(#a5641f,#e2a64c,ss(.28,.42,m));' },
};
export const artOf = rider => rider && MOTIF[rider] && COLOURS[rider] ? rider : null, huesOf = rider => { const C = COLOURS[rider]; return [C[3], C[1], C[0]]; } /* white, bright and dark for what is one colour */, wordsOf = rider => [LOOK[rider]?.number || '', LOOK[rider]?.name || ''];
// Shader text: vec3 painted(vec3 a, int on, bool front), and what it needs. front: from the other side drawing and letters would stand mirrored
export function artCode(rider) {
  const C = COLOURS[rider], L = { ...PLAIN, ...LOOK[rider] };
  return paintCode(`uniform sampler2D uPrint,uWords;
#define ss smoothstep
#define IN(d) ss(K,-K,d)
#define PRINT(u) texture(uPrint,u).rgb
#define DRAW(v) motif(v,fwidth((v).y)+1e-5,c)
const vec3 INK=${C[0]},FIELD=${C[1]},STRIPE=${C[2]},BONE=${C[3]};
float BAND(float a,float b,float x){float e=fwidth(x)*.7+1e-5;return ss(a-e,a+e,x)*(1.-ss(b-e,b+e,x));}
float STEP(float a,float x){float e=fwidth(x)*.7+1e-5;return ss(a-e,a+e,x);}
float cap(vec2 v,vec2 a,vec2 b,float r,float q){vec2 d=b-a;float h=clamp(dot(v-a,d)/dot(d,d),0.,1.);return length(v-a-d*h)-mix(r,q,h);}
void motif(vec2 v,float K,inout vec3 c){if(dot(v,v)>3.2)return;${MOTIF[rider]}}
float WORD(vec2 q,float line){vec2 u=vec2(.5+.5*q.x,.25-.25*q.y+.5*line);float a=texture(uWords,u).r;return abs(q.x)<1.&&abs(q.y)<1.?a:0.;}
vec3 painted(vec3 a,int on,bool front){vec3 c=BONE;float side=front?-1.:1.;
 if(on==${ON.sail}){vec2 v=vec2(a.x*side,a.y);float h=a.z;c=mix(BONE,vec3(1),.35);${L.sail}c=mix(c,INK,WORD((v-vec2(0.,-1.75))/vec2(1.0,.5),0.));}
 else if(on==${ON.jib}){float h=a.z;vec2 v=a.xy;c=mix(BONE,vec3(1),.35);${L.jib}}
 else if(on==${ON.kite}){vec2 v=vec2(a.x*side,a.y);float h=a.z;${L.kite}}
 else if(on==${ON.hull}){float x=a.x,h=a.y,z=a.z;${L.hull}}
 else if(on==${ON.deck}){float x=a.x,z=a.y;if(a.z>1.5)c=vec3(.58,.60,.58);else if(a.z<.5)c=mix(BONE,vec3(1),.35);else{c=vec3(.045);${L.deck}}}
 else if(on==${ON.top}){vec2 v=vec2(a.z,a.x-.63)/.16;float h=.5+a.x/2.26;if(a.y<.38){float x=a.x,z=a.z;h=a.y/.62;${L.hull}}else{{${L.kite}}vec2 q=vec2(a.z,a.x+.72),d=abs(q)-vec2(.135,.115);float e=max(d.x,d.y);c=mix(c,INK,STEP(-.012,-e));c=mix(c,BONE,STEP(0.,-e));c=mix(c,INK,max(WORD((q-vec2(0.,.035))/vec2(.14,.075),0.),WORD((q+vec2(0.,.068))/vec2(.13,.040),1.)));}}
 else{vec2 q=a.xy;c=mix(BONE,INK,WORD(q/vec2(.92,.62),1.));}
 return c;}
`); }
// The number over the name, white on black, 256 x 128. A name is two words: the rudder hangs between them
export function words(gl, rider) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 128; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const [number, name] = wordsOf(rider), two = name.split(' '), size = (list, wide) => { let n = 58; do x.font = `900 ${n -= 2}px system-ui, "Helvetica Neue", Arial, sans-serif`; while (list.some(w => x.measureText(w).width > wide) && n > 12); }; size([number], 236); x.fillText(number, 128, 34); size(two, 104); two.forEach((w, i) => x.fillText(w, 62 + 132 * i, 98));
  const t = gl.createTexture(), unit = gl.getParameter(gl.ACTIVE_TEXTURE); gl.activeTexture(gl.TEXTURE0); const was = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, was); gl.activeTexture(unit); return t; }
