// The sky of all pictures: the blue, the glow round the sun, a low sun's colours, and two kinds of cloud. Used where the sky itself is drawn, for the map the water mirrors, and for the haze.
// Heaped clouds lie on a flat layer; what makes them look round is that each spot is compared with the one a little nearer to the sun: where that is thinner the light reaches it. Above them thin ice cloud, drawn out by the wind, which a low sun lights from below.
// All that noise is worked out for a round picture of the clouds, once and then a few rows a frame (src/skymap.js); the screen only looks it up.
export const SKY_FN = `
uniform vec3 uSun,uSunCol,uZen,uHor;uniform vec4 uSkyP; // haze cloud land time
float closed(){return smoothstep(.5,.72,uSkyP.y);} // a closed sky is evenly grey, with a wide glow and no disc
float lowSun(){return exp(-9.*max(uSun.y,0.))*(1.-.75*closed());} // 1 with the sun on the horizon, .4 at 6 degrees, .05 at 19
vec3 skyBase(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-y*mix(5.5,2.6,uSkyP.x)));float m=max(dot(d,uSun),0.),q=lowSun();
 if(q>.01){float a=.5+.5*dot(d.xz,uSun.xz)/max(length(d.xz)*length(uSun.xz),1e-4);a*=a; // toward the sun gold, then orange down at the sea; across from it a band of rose over the blue of the earth's own shadow
  vec3 west=mix(vec3(.86,.50,.24),vec3(1.12,.36,.06),exp(-y*8.)),east=mix(vec3(.33,.22,.34),vec3(.16,.19,.30),exp(-y*18.));c=mix(c*(1.-.35*q),mix(east,west,a),q*exp(-y*mix(5.2,3.4,a))*.92);}
 c+=uSunCol*(.22*pow(m,6.)+.38*pow(m,60.))*mix(.6,1.,uSkyP.x)*(1.-.7*closed())*(1.-.45*q);return c;}
uniform vec2 uDrift; // where on their layer the clouds are looked at from, see src/skymap.js
float cloudK=0.; // how much of the sky cloud hides where clouds() last looked
float puff(vec2 p){float n=2.*vn2(p)-1.;return 1.-n*n;} // rounded heaps with creases between them
float heap(vec2 p){float s=.62*vn2(p),a=.24;for(int i=0;i<2;i++){p=mat2(1.7,1.1,-1.1,1.7)*p;s+=a*puff(p*.9);a*=.5;}return s;}
float cloudFine=0.; // how far apart two points of the picture lie on the layer: what is finer than that is left out, or it breaks into teeth low over the sea, where a long lens shows it
float wisps(vec2 p){float s=0.,a=.17,w=cloudFine*7.5;for(int i=0;i<4;i++){s+=a*(vn2(p)-.5)*(1.-smoothstep(.35,.9,w));w*=2.02;p=mat2(1.7,1.1,-1.1,1.7)*p+3.1;a*=.62;}return s;} // the finest: frayed edges, and lumps on what stands overhead
// The clouds of a direction as a layer: their light, and how much of what is behind them still comes through.
vec4 cloudLayer(vec3 d){if(d.y<.012)return vec4(0,0,0,1);float q=lowSun(),m=max(dot(d,uSun),0.),up=smoothstep(.012,.10,d.y);vec2 v=d.xz/(.6*d.y+.12)+uDrift;vec4 o=vec4(0,0,0,1);
 vec3 day=uSunCol*mix(vec3(1.),vec3(1.12,.56,.30),q),shade=mix(uHor*.62+uZen*.55,vec3(.20,.16,.24),q*.8);
 {vec2 h=v*.95+vec2(0.,3.);h=mat2(.94,.34,-.34,.94)*h;float a=vn2(h*.8+7.),b=vn2(h*1.9+2.);h+=vec2(.5*a,.42*b);float s=vn2(h*vec2(1.6,3.6))*.5+vn2(h*vec2(4.6,10.))*.3+mix(vn2(h*vec2(11.,27.)),.5,smoothstep(.35,.9,cloudFine*12.))*.2,k=smoothstep(.36,1.0,s*(.5+.8*a))*.42*smoothstep(.05,.30,d.y)*(1.-closed())*clamp(1.+uSkyP.y,.3,1.);
  o=vec4(day*mix(.62,.80,q)*(.75+.8*pow(m,5.))*k,1.-.65*k);}
 vec2 p=v*1.5,s=normalize(uSun.xz+1e-4)*(.16+.10*q);float n=heap(p),w=vn2(p*.23+4.),f=wisps(p*5.);
 float edge=.85-mix(.62,1.02,closed())*uSkyP.y-.30*(w-.5)*(1.-closed()),N=n+.03+f,k=smoothstep(edge-.05,edge+mix(.20,.50,closed()),N)*up,thick=smoothstep(edge+.06,edge+.46,N);
 float lit=clamp(.66+2.6*(n+.03+1.15*f-heap(p+s))-.60*thick,0.,1.);
 vec3 body=mix(shade,day*mix(.80,.72,q)+uHor*.14,mix(lit,.45,.8*closed())),thin=day*(1.-thick)*(.30*pow(m,4.)+1.5*pow(m,24.));
 k*=.95*(1.-exp(-d.y*13.)*.72*(1.-.4*closed()));return vec4(o.rgb*(1.-k)+(body+thin)*k,o.a*(1.-k));} // low down the air in front of them takes over
vec3 clouds(vec3 d,vec3 c){vec4 L=cloudLayer(d);cloudK=1.-L.a;return c*L.a+L.rgb;}
vec3 skyFull(vec3 d){return clouds(d,skyBase(d));} // the land in front of it is real: src/coast.js
`;

// The blue and the glow alone, for haze over the water: far off it has the colour of the sky above the horizon, also in front of land.
// The names with an S are the sky as it is seen, a little darker at some places than the light it gives.
export const SKY_BASE = 'uniform vec3 uSunColS,uZenS,uHorS;uniform vec4 uSkyP;' + SKY_FN.slice(SKY_FN.indexOf('float closed'), SKY_FN.indexOf('uniform vec2 uDrift')).replace(/\b(uSunCol|uZen|uHor)\b/g, '$1S');

// The picture: the whole upper half of the sky in a circle, straight up in the middle, the horizon at the rim. Low sky has more of it than its share: there the clouds lie close together, and there people look, through long lenses too (the height is (1 - r r) squared). Square roots, so that 8 bits do for dark and bright.
export const CLOUD_FS = (noise: string) => `#version 300 es
precision highp float;in vec2 vP;out vec4 o;
${noise}${SKY_FN}
void main(){float r=dot(vP,vP);if(r>1.05){o=vec4(0,0,0,1);return;}float e=max(1.-r,0.),y=e*e;vec2 h=vP*sqrt((1.+y)*(1.+e)),v=h/(.6*y+.12);cloudFine=max(length(dFdx(v)),length(dFdy(v)));vec4 L=cloudLayer(vec3(h.x,y,h.y));o=vec4(sqrt(clamp(L.rgb*.25,0.,1.)),L.a);}`;
// Looking it up. uShift: how far they have moved since it was drawn: the ray is turned to where that cloud was then. One read, no noise; a second one to fray the edges could not be seen and cost as much again.
// While a fresh picture takes over, both are read: uOld is how much of the old one is left.
export const CLOUD_READ = `
uniform sampler2D uClouds,uCloudsOld;uniform vec4 uShift;uniform float uOld; // now, old | how much old
vec4 cloudAt(sampler2D s,vec2 v){float V=dot(v,v),y=max((sqrt(1.+.3456*V)-.072*V)/(1.+.36*V),0.);return textureLod(s,.5+.5*v*(.6*y+.12)/sqrt((1.+y)*(1.+sqrt(y))),0.);}
vec3 cloudsRead(vec3 d,vec3 c){if(d.y<.012)return c;vec2 v=d.xz/(.6*d.y+.12);vec4 L=cloudAt(uClouds,v+uShift.xy);if(uOld>0.)L=mix(L,cloudAt(uCloudsOld,v+uShift.zw),uOld);cloudK=1.-L.a;return c*L.a+L.rgb*L.rgb*4.;}
`;
// The share of the sun's light that the clouds let through to a place (x, z), 1 in the open: SkyMap.sunAt() is the same on the CPU, from the same map, which src/skymap.js works out. For the corners of a mesh, not for pixels: the edge of such a shadow is far wider than a triangle.
export const SUN_AT = `
uniform highp sampler2D uShadeMap;uniform vec4 uShade; // one over its width, what that makes of the origin, how dark; all 0: no shadows
float sunAt(vec2 p){vec2 q=p*uShade.x+uShade.yz,e=abs(q*2.-1.);vec2 c=textureLod(uShadeMap,q,0.).rg;return 1.-uShade.w*mix(c.r,c.g,smoothstep(.75,.98,max(e.x,e.y)));}
`;
// The two shaders of a mesh made to stand in those shadows: the corners look the shade up, and the pixels have the sun's colour already dimmed, so a pixel reads no more than before. at: the place, as the vertex shader calls it.
export const shadedVS = (vs: string, at: string) => vs.replace(/void main\(\)\{/, SUN_AT + 'out float vLit;\nvoid main(){').replace(/\}\s*$/, `vLit=sunAt(${at});}\n`);
export const shadedFS = (fs: string) => fs.replace(/\buSunCol\b/g, 'sunCol').replace(/(uniform vec3 [^;]*)\bsunCol\b([^;]*;)/, '$1uSunCol$2in float vLit;vec3 sunCol;').replace(/void main\(\)\{/, 'void main(){sunCol=uSunCol*vLit;');
