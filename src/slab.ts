// A ledge and the heavy lip it throws: settings `ledge` and `slab` in src/breaks.js (Mavericks). The falling water itself is solved in the tank. What is added here is air:
// a real lip tears to foam on its outside, so it looks half as thick again as the water in it. contact() and water() know the solved water only; foamOn() says how thick the foam on it is.
import { LM } from './layout.js';
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, f = (x: number) => Number.isInteger(x) ? x + '.' : String(x);
export const FLAT = [1, -13, -6]; // no ledge
// ledge: [share of its height that a wave has far out, clock at which it starts to stand up, clock at which it is up]. Speed of the water goes with height, as in any long wave.
export const rise = (g: number[], tau: number) => g[0] + (1 - g[0]) * ss(g[1], g[2], tau);
// Metres of foam on the outside of the lip at column c. slab.foam: its usual thickness, in L. Uneven along the wave in teeth 4 to 14 m apart.
export function foamOn(slab: { foam: number } | null | undefined, L: number, seed: number, td: number, te: number, c: number, z: number) {
  if (!slab || c < LM.crest || c > LM.tip + 5 || te < -0.3) return 0; const n = teeth(z, te, seed);
  return slab.foam * L * ss(LM.crest + 2, LM.tip - 12, c) * (1 - 0.7 * ss(LM.tip - 11, LM.tip - 2, c)) * (1 - ss(LM.tip, LM.tip + 5, c)) * ss(-0.3, 0.5 * td, te) * (1 - ss(td + 0.1, td + 0.7, te)) * (0.35 + 1.3 * n);
}
const teeth = (z: number, te: number, s: number) => 0.5 + 0.23 * Math.sin(0.46 * z + 5 * s + 0.5 * te) + 0.17 * Math.sin(0.93 * z + 9 * s - 0.8 * te) + 0.1 * Math.sin(1.71 * z + 13 * s);
export const SLAB_GLSL = `
uniform vec3 uLe;                        // ledge, as above
uniform vec4 uSl;                        // foam on the lip in L, torn foam round the crest, streaks on the face, darkness under the lip
float rowGap=0.;float keep(float len){return 1.-ss(.12,.28,rowGap/len);} // rowGap: metres between the rows of the mesh here, set in WATER_VS. A lump shorter than four to eight rows cannot be drawn by them: it stood up as a fold of paper, or as a pointed peak against the sky
float teeth(float z,float te,float s){return .5+.23*keep(13.7)*sin(.46*z+5.*s+.5*te)+.17*keep(6.8)*sin(.93*z+9.*s-.8*te)+.1*keep(3.7)*sin(1.71*z+13.*s);}
float foamOn(float L,float s,float td,float te,float c,float z){return uSl.x*L*ss(${f(LM.crest + 2)},${f(LM.tip - 12)},c)*(1.-.7*ss(${f(LM.tip - 11)},${f(LM.tip - 2)},c))*(1.-ss(${f(LM.tip)},${f(LM.tip + 5)},c))*ss(-.3,.5*td,te)*(1.-ss(td+.1,td+.7,te))*(.35+1.3*teeth(z,te,s));}
`;
// In WATER_VS. pos and N of the lip with its foam, how white it is, and torn foam round the crest.
export const SLAB_VS = `
 if(uSl.x>0.&&uKind[1].z>2.&&c>=0.&&c<=LAST&&reefOn>0.){
  float s=v.y,h=foamOn(L,s,v.z,j.te,c,z),n=teeth(z,j.te,s),wet=ss(v.z-.7,v.z-.1,j.te); // wet: near the water the curtain is torn through, white on both sides
  if(h>0.){vec2 t=ds/max(length(ds),1e-4);float g=foamOn(L,s,v.z,j.te,c,z+.4);float k=mix(.5,vn2(vec2(z*.7+s,c*.21-2.*j.te)),keep(2.9)); // lumps on its back
   h*=.6+.8*k;pos+=vec3(-t.y,t.x,0.)*h;N=normalize(N-vec3(0,0,1.*(g-h/(.6+.8*k))/.4+.3*(k-.5)));}
  feather=max(feather,reefOn*ss(-.35,.2,j.te+.35*(n-.5))*ss(CREST-4.,CREST+9.,c+9.*(n-.5))*(1.-ss(TIP+3.+7.*wet,TIP+11.+20.*wet,c))*(1.-ss(.5,1.1,post)));
  resid=max(resid,uSl.y*reefOn*ss(CREST-28.,CREST-4.,c)*(1.-ss(CREST+12.,TIP+8.,c))*ss(-3.,-.7,j.te)*(1.-ss(1.,2.,post)));
  if(c>CAVE)body=max(body,ss(-.02,.2,post)*(1.-ss(.5+.25*n,.75+.3*n,dist/L))*ss(-.05,.02,dist/L)*(1.-ss(2.5,4.,post)));} // white down to the water ahead of the foot
`;
// In WATER_FS, before the ripples are used: ripples that the water has stretched up the face. They sit on the label, so they climb with the water and go over with it. Dark marks a few metres long with gaps between, not combed lines.
// Flat water has no streaks, but its troughs are darker: seen from near the water that is what shows of a chop.
export const SLAB_FACE = `
 float streak=0.;if(uSl.z>0.){float flat1=max(ss(CREST,CREST-12.,vS.x)+ss(150.,180.,vS.x),ss(CAVE-10.,CAVE+4.,vS.x)*ss(.72,.95,Nw.y));
  if(flat1>0.){ // flat water: short waves of 6 down to .3 m with sharp crests, not the drawn-out marks of the face. A place reads the one or the other, seldom both: this block is a tenth of the frame at Mavericks. The shortest end at 125 m, where they are finer than a pixel
   vec3 a=vec3(d1.xy-.5,d1.b-.5);a.xy*=4.5*max(.3,1.+3.*a.z);float near=IF_RIPPLES?max(0.,1.12*exp(-dist/(3.*uM.z))-.12):0.;if(near*flat1>.02){vec4 b=textureGrad(uRip,mat2(.8,.6,-.6,.8)*r2*3.75,mat2(.8,.6,-.6,.8)*r2x*3.75,mat2(.8,.6,-.6,.8)*r2y*3.75);a.xy+=near*1.1*max(.3,1.+3.*(b.z-.5))*(mat2(.8,-.6,.6,.8)*(b.xy-.5));}
   sl=mix(sl,sl*.5+vec2(uRr.x*a.x-uRr.y*a.y,uRr.y*a.x+uRr.x*a.y)/max(length(uRr.xy),1e-6)*far*calm*air.x,flat1);}
  sl/=sqrt(1.+dot(sl,sl)*2.);/* steeper ones hide behind the next, and mirror the water at their foot: hard green spots */streak=uSl.z*far*calm*((d2.b-.5)*.9+(d1.b-.5)*.7)*.3;
  if(vS.x>CREST-8.&&vS.x<190.&&vS.z>-4.){float a=uSl.z*(1.-flat1)*ss(-4.,-1.,vS.z)*ss(CREST-8.,CREST+4.,vS.x)*(1.-ss(150.,180.,vS.x));if(a>.01){vec2 w=vec2(d2.x-.5,d1.b-.5),q=vec2(uv.y*.052+uv.x*.007+.03*w.x,uv.x*.0165+.05*w.y);float slow=.65*vQ.w+.35*vUV.w-.45;
  vec4 A=textureGrad(uDet,.5*q,ux.yx*vec2(.026,.00825)+ux.xy*vec2(.0035,0),uy.yx*vec2(.026,.00825)+uy.xy*vec2(.0035,0));float m=ss(.16,.90,A.b+.45*slow)/* soft: at .40 to .66 the dark streaks were patches with a jagged edge, like camouflage */;sl.y+=a*((A.x-.5)*1.2);sl.x+=a*(A.y-.5)*.5;streak+=a*((.35-m)*1.05+slow*.8);}}}
 float roof=min(.9,2.*uSl.w)*ss(TIP-1.,TIP+4.,vS.x)*(1.-ss(CAVE-4.,CAVE+16.,vS.x))*ss(-.3,.4,vS.z),shade=uSl.w*ss(.0,.42,vS.w)*ss(-3.,-.4,vS.z)*ss(CREST-2.,CREST+10.,vS.x);
`;
// In WATER_FS, once the foam of the lip is known: a solid soft white with lumps, and an outline that fades into the mist. lb: slope and height of those lumps.
// Their place is z and how far down the outside of the lip (y - x), so they are never drawn out into creases as marks tied to the water are. They still fall with it: two copies take turns, each carried along at the speed of the water here for a second or so while it is seen, and starting afresh while it is not. Divided by the length of their weights, so the lumps do not go flat while both are seen.
export const SLAB_LIP = `
 vec3 lb=vec3(0,0,1);float lump=.555,fold=1.,glas=1.;if(uSl.x>0.){vec3 ng=cross(gx,gy);float tu=vS.x>TIP?(abs(vN.x-vN.y)-abs(vN.x+vN.y))/max(length(vN),1e-4):-1.,ud=tu>0.?1.:-1.,sd=abs(ng.z)>.93*length(ng)?.7:0.;vec2 P=vec2(uv.y+sd*(vPos.y-ud*vPos.x),vPos.y+ud*vPos.x),px=vec2(ux.y+sd*(gx.y-ud*gx.x),gx.y+ud*gx.x),py=vec2(uy.y+sd*(gy.y-ud*gy.x),gy.y+ud*gy.x); // ud: the blunt end under the lip lies across the back of it, so there the lumps are laid the other way, or they are drawn out into stripes; by the smooth normal, not triangle by triangle. sd: the same for the sides of a tongue, which look along the wave. Only where they do so almost wholly: it is decided triangle by triangle, and at .75 single triangles of the falling lip were laid the other way, flat pointed panels like folded paper to a rider close to it
 
  if(vF.y>.02){// full: where the lip is seen at a slant the lumps are pressed into fine lines, and every row of the mesh bent them: zigzag folds, as in cloth. There the fine ones go and the broad ones lie flatter. They all fall at one speed: with that of each place, which has a bend at every row too, they were folded still more
   float full=ss(.30,.80,abs(px.x*py.y-px.y*py.x)/max(max(dot(px,px),dot(py,py)),1e-9)),on=ss(.05,.4,vF.y),h=0.,run=t*3.132/sqrt(uM.z);vec2 g=vec2(0),wp=.25*(d2.xy-.5);vec3 q=vec3(0);float n2=0.;
   for(int i=0;i<2;i++){float ph=fract(run+.5*float(i)),w=1.-abs(2.*ph-1.),k=floor(run+.5*float(i));vec2 r=P+wp+vec2(0,uM.z*1.6*(ph-.5))+vec2(7.3,3.1)*mod(k,64.)+5.*float(i);
    vec4 a=textureGrad(uBil,r*.071,px*.071,py*.071),b=full>0.?textureGrad(uBil,mat2(.8,.6,-.6,.8)*r*.23,px*.23,py*.23):vec4(.5,.5,.555,0); /* nothing of it is seen at a slant */n2+=w*w;q+=w*vec3((a.xy-.5)*3.2*mix(.4,1.,full)+mat2(.8,-.6,.6,.8)*(b.xy-.5)*2.4*full,(a.z-.555)*.6+(b.z-.555)*.4*full);}
   q/=sqrt(n2);q.xy*=1.15;q.z*=ss(0.,.3,abs(tu));/* where ud turns over there is no lump at all, or the foam under the lip ended there in ruled stripes */h=lump=.555+q.z*1.4;on*=.3+.7*ss(.35,.65,.5*vQ.w+.5*vUV.w);on*=1.-.5*ss(TIP,TIP+4.,vS.x);/* rough in places, a hard clean sheet between them */lb=vec3(q.xy*vec2(1,-1)*on,mix(1.,.45+.55*ss(.05,.85,h),on));vec2 fq=vUV.yx/uM.z+vec2(.10,.35)*(d2.xy-.5)+vec2(.10,.25)*(d1.xy-.5),fx=ux.yx/uM.z,fy=uy.yx/uM.z;const vec2 fa=vec2(2.6,.24),fb=vec2(.95,.12);float st=hex(uFoam,fq*fa+.7,fx*fa,fy*fa,FOAM).a*.5+hex(uFoam,fq*fb+.4,fx*fb,fy*fb,FOAM).a*.5+.35*(h-.55),rim=0.;const vec2 k1=vec2(1.3,.13),k2=vec2(3.6,.24);float land=ss(-.40,-.05,vS.y);vec2 fp=(vec2(uv.y,vPos.y-vPos.x)+.6*wp+vec2(0,uM.z*1.6*run))/uM.z,fu=vec2(ux.y,gx.y-gx.x)/uM.z,fv=vec2(uy.y,gy.y-gy.x)/uM.z; /* not P: that turns triangle by triangle, and the folds ended there in squares */vec2 th=(land<1.?hex(uFoam,fq*k1,fx*k1,fy*k1,FOAM).ab*(1.-land):vec2(0))+(land>0.?hex(uFoam,fp*k1+.2,fu*k1,fv*k1,FOAM).ab*land:vec2(0));glas=th.y+.12*(th.x-.42);/* its broad blotches alone, for the green in WATER_FS: with the outlines of the lumps that was thin lines and rings, which slid down fast and flickered */fold=ss(.32,.78,th.x+.45*(hex(uFoam,fp*k2+.6,fu*k2,fv*k2,FOAM).a-.42)+.12*(h-.55));rim=max(ss(TIP-14.,TIP-3.,vS.x),1.-ss(CREST+2.,CREST+14.,vS.x));foam=max(foam*(1.-ss(.05,.4,vF.y)),mix(.97*ss(.10,.74,st+.34*rim+.95*(min(vF.y,1.)-1.)),.97*ss(.12,.95,vF.y*(.55+.9*f2.a)+.5*(h-.55))*(1.-ss(.45,.85,vS.z)*ss(TIP+.5,TIP+3.5,vS.x+3.*(f2.a-.5))),ss(TIP-1.,TIP+2.,vS.x)));lb.z*=mix(1.,.8,on*(1.-ss(.25,.6,h))); // fold: the thick and thin of the sheet, 1 white and 0 grey, in WATER_FS: tied to the water while it falls, which draws it out along the fall; from the landing on (land) laid down the outside and falling at one speed, or the water that piles up there presses it into loops. Once the lip falls, the white ends within a few steps of its torn edge and the underside is dark water like the tube behind it: grey foam all over it was a flat board with a ruled outline. under it: the white goes out softly, broken by the fine foam, and its lumps lie flatter. Cut off sharply along them it was a comb of even dark pleats to a rider who looks along the wave. outside: white streaks down the fall, thicker at the crest and the edge, with dark water in the thin places between. Evenly white it was a shell of paper
 }}
`;
