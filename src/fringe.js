// The torn edge of the thrown lip. The water itself ends in the rounded lobes of src/lineup.js, a few metres wide and the same on the CPU and the GPU. What hangs from them is finer than the mesh: a rim of foam that runs on
// ahead of the edge, along the sheet, and is torn here, pixel by pixel, into lobes of many sizes, threads that thin out, and drops. It is air and foam: contact() and water() do not know it.
// Setting `fringe` in src/breaks.js: [how far the longest pieces reach, in L; size of the lobes, 1 is 1 to 5 m; how many threads and drops, 0 to 1]. Read off film: docs/LINEUP.md.
import { LM } from './layout.js';
const f = x => Number.isInteger(x) ? x + '.' : String(x);
// In WATER_VS, after the lip has its foam. vE: share of the way out along the rim, 0 on the water. The rim is a sheet with two sides, like the lip, both cut alike. It grows as the lip falls and is gone when it lands.
export const FRINGE_VS = `
 float ext=0.;if(uFr.x>0.&&uKind[1].z>2.&&c>TIP-5.&&c<${f(LM.tip + 4.5)}&&reefOn>0.){float e=reefOn*ss(.0,.7,j.te)*(1.-ss(v.z-.14,v.z+.04,j.te));
  if(e>0.){vE=ss(TIP-4.,TIP,c);pos+=vec3(normalize(section(j,int(TIP)-4,z).p-section(j,int(TIP)-7,z).p+1e-5),0.)*(ext=L*uFr.x*vE*e);
   // The lip is thick, so its underside starts well below its back. Drawn out as a sleeve, a cut in the outer side showed the dark wave through the gap. So the underside of the rim lies close under the outer side, back to its root, and what is between that and the lip's own underside is closed by a blunt end
   if(c>TIP){float m=2.*TIP-c,u=ss(TIP-4.,TIP,m),h=foamOn(L,v.y,v.z,j.te,m,z);int i=int(m);vec2 a=section(j,i-2,z).p,b=section(j,i+1,z).p,d=normalize(b-a+1e-5),o=normalize(section(j,int(TIP)-4,z).p-section(j,int(TIP)-7,z).p+1e-5);h*=.6+.8*mix(.5,vn2(vec2(z*.7+v.y,m*.21-2.*j.te)),keep(2.9));
    float on=ss(0.,.25,e)*(uSl.x>0.?1.-.5*ss(1.,4.,rowGap):1.); /* a heavy lip: where the rows are far apart the two sides are cut into triangles the other way round, and one came through the other as a grey wedge: more room between them */ pos=mix(pos,vec3(section(j,i,z).p+vec2(-d.y,d.x)*(h-.0015*L*(TIP-m)*(m+4.-TIP)-(uSl.x>0.?.004*L*(1.-u):0.))+o*L*uFr.x*u*e,z),on);vE=mix(vE,u,on);ext*=mix(1.,u,on);}}} // ext: metres out, for the textures, or they would be drawn out into streaks along the rim
`;
// In WATER_FS, first of all. uFr.w: 1 where the canvas has several samples a pixel, which then soften the cut. cover: share of the pixel that is left. rq: how thick the foam is, 0 at a torn edge.
export const FRINGE_FS = `
 float cover=1.,rq=1.;if(vE>.01){float r=vE*uFr.x*uM.z*uFr.y,s=vUV.y*uFr.y,T=vS.z*sqrt(uM.z)*.31*uFr.y,eye=distance(uEye,vPos); // metres out and along the wave, and a clock: the pieces change as they fall
  // n: how far the water holds together here, short of the end of the rim, which is straight. It is torn from the moment the lip lets go: left whole while it was short, it was a ruled line to a rider on top of the wave. Where it is gone again nothing is cut: its last columns are the lip itself
  vec4 a=texture(uFoam,vec2(s*.0271,.034*T+.018*r)),b=texture(uFoam,vec2(s*.0893+.3,.055*T+.070*r)),d=texture(uFoam,vec2(s*.31+.6,.10*T+.24*r));
  float n=2.3*(a.a*.62+b.a*.38+d.a*.14-.42);n/=1.+.9*max(n,0.);n=mix(1.05,n,ss(-.02,.30,vS.z)*(1.-ss(-.14,.04,vS.y)));float thread=ss(.62,.92,d.a*.75+b.a*.35),q=(n+uFr.z*.55*thread-vE)*(1.+2.*n);
  // clots and drops of two sizes, bent out of round and bunched: many in one place, none in the next. Close to the eye they would be discs as wide as a hand, so they go there and only the spray is left
  vec2 w=(d.ra-.4)*vec2(.011,.009);vec4 g=texture(uFoam,vec2(s*.047+.1,.031*r-.09*T)+w),h=texture(uFoam,vec2(s*.151+.7,.113*r-.23*T)+1.7*w);
  float many=.30+.75*a.b-.45*(vE-n)-.9*ss(.55,1.,vE+.5*(d.a-.4)),clot=g.g*.62+g.a*.45+.22*d.r-1.12+.26*many,fine=h.g*.7+h.a*.35-1.02+.34*many;
  q=max(q,min(uFr.z*1.6*max(clot,.8*fine),vE-n)-1.2+1.2*ss(1.2,4.5,eye));rq=clamp(q*1.6,0.,1.);float root=ss(TIP+.5,TIP+2.,vS.x)*ss(.3,.8,vS.z);if(root>0.)q=mix(q,min(q,2.2*(vE-.10-.55*a.a)),root); // the underside of the rim thins out towards its root too, in tongues, and shows the lip behind it: it ended there along a ruled line
  q-=uCurtain>0.&&uT.w>.5?2.6*(1.-ss(2.,9.,eye))*(.35+1.5*(1.-(.5*a.b+.5*d.b))):1.5*(1.-ss(.3,1.8,eye))*(.2+1.2*(1.-a.b)); // (Jaws, Waimea: a lip so big and coarse begins to tear at 9 m; at 4 m it was flat plates with ruled edges beside the rider) a lip that passes the lens comes apart into spray: holes open in it, it does not fade as a whole, which showed as a grid of dots
  float mist=.08+.22*h.a*b.b,grain=(h.a-.45)*.30;cover=clamp(.5+(q+mist*grain)/max(fwidth(q),mist),0.,1.); // no outline: the edge thins out over a hand's breadth
  float dot4=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));/* a lip that passes the lens goes in grains: with a few samples a pixel a smooth fade shows as steps */if(eye<6.)cover=clamp(cover*ss(.15,.7,eye)*1.12+.12*(dot4-.75),0.,1.);cover=uFr.w>.5?cover:step(dot4*.3+.35,cover);if(cover<.06)discard;}
`;
