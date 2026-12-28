// The sky of all pictures: the blue, the glow round the sun, a low sun's colours, and two kinds of cloud. Used where the sky itself is drawn, for the map the water mirrors, and for the haze.
// Heaped clouds lie on a flat layer; what makes them look round is that each spot is compared with the one a little nearer to the sun: where that is thinner the light reaches it. Above them thin ice cloud, drawn out by the wind, which a low sun lights from below.
// 11 values of noise for a spot of sky, 10 before.
export const SKY_FN = `
uniform vec3 uSun,uSunCol,uZen,uHor;uniform vec4 uSkyP; // haze cloud land time
float closed(){return smoothstep(.5,.72,uSkyP.y);} // a closed sky is evenly grey, with a wide glow and no disc
float lowSun(){return exp(-9.*max(uSun.y,0.))*(1.-.75*closed());} // 1 with the sun on the horizon, .4 at 6 degrees, .05 at 19
vec3 skyBase(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-y*mix(5.5,2.6,uSkyP.x)));float m=max(dot(d,uSun),0.),q=lowSun();
 if(q>.01){float a=.5+.5*dot(d.xz,uSun.xz)/max(length(d.xz)*length(uSun.xz),1e-4);a*=a; // toward the sun gold, then orange down at the sea; across from it a band of rose over the blue of the earth's own shadow
  vec3 west=mix(vec3(.86,.50,.24),vec3(1.12,.36,.06),exp(-y*8.)),east=mix(vec3(.33,.22,.34),vec3(.16,.19,.30),exp(-y*18.));c=mix(c*(1.-.35*q),mix(east,west,a),q*exp(-y*mix(5.2,3.4,a))*.92);}
 c+=uSunCol*(.22*pow(m,6.)+.38*pow(m,60.))*mix(.6,1.,uSkyP.x)*(1.-.7*closed())*(1.-.45*q);return c;}
float cloudK=0.; // how much of the sky cloud hides where clouds() last looked
float puff(vec2 p){float n=2.*vn2(p)-1.;return 1.-n*n;} // rounded heaps with creases between them
float heap(vec2 p){float s=.62*vn2(p);p=mat2(1.7,1.1,-1.1,1.7)*p;s+=.24*puff(p*.9);p=mat2(1.7,1.1,-1.1,1.7)*p;return s+.12*puff(p);}
vec3 clouds(vec3 d,vec3 c){if(d.y<.012)return c;float q=lowSun(),t=uSkyP.w,m=max(dot(d,uSun),0.),up=smoothstep(.012,.10,d.y);
 vec3 day=uSunCol*mix(vec3(1.),vec3(1.12,.56,.30),q),shade=mix(uHor*.62+uZen*.55,vec3(.20,.16,.24),q*.8);
 {vec2 h=d.xz/(d.y+.20)*.9+vec2(t*.0012,3.);h=mat2(.94,.34,-.34,.94)*h;float a=vn2(h*.8+7.),b=vn2(h*1.9+2.);h+=vec2(.5*a,.42*b);float s=vn2(h*vec2(1.6,3.6))*.6+vn2(h*vec2(4.6,10.))*.4,k=smoothstep(.36,1.0,s*(.5+.8*a))*.42*smoothstep(.05,.30,d.y)*up*(1.-closed());c=mix(c,c*.35+day*mix(.62,.80,q)*(.75+.8*pow(m,5.)),k);}
 vec2 p=d.xz/(d.y+.12)*1.5+vec2(t*.004,0.);vec2 s=normalize(uSun.xz+1e-4)*(.16+.10*q);float n=heap(p),w=vn2(p*.23+4.);p=mat2(1.6,1.2,-1.2,1.6)*p*2.;float f=vn2(p*2.6);n+=.10*f+.05*vn2(p*6.)-.07; // big, small, finest
 float want=uSkyP.y,edge=.85-mix(.62,1.02,closed())*want-.30*(w-.5)*(1.-closed()),k=smoothstep(edge-.05,edge+mix(.25,.50,closed()),n)*up,thick=smoothstep(edge+.06,edge+.46,n);
 float sun=heap(d.xz/(d.y+.12)*1.5+vec2(t*.004,0.)+s),lit=clamp(.66+2.6*(n-.05*f-sun)-.52*thick,0.,1.);
 vec3 body=mix(shade,day*mix(.80,.72,q)+uHor*.14,mix(lit,.45,.8*closed())),thin=day*(1.-thick)*(.30*pow(m,4.)+1.5*pow(m,24.));cloudK=k*.93;
 vec3 far=mix(body+thin,c,exp(-d.y*13.)*.72*(1.-.4*closed()));return mix(c,far,k*.95);} // low down the air in front of them takes over
vec3 skyFull(vec3 d){return clouds(d,skyBase(d));} // the land in front of it is real: src/coast.js
`;
