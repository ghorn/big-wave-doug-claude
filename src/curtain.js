// The thrown lip of a break with a `curtain` (src/breaks.js), in WATER_FS after its streaks: the falling water is not a cloth with a white hem but a heavy, lumpy mass. It is thickest at the torn edge and climbs from there in tongues of very uneven
// height, up to the crest in one place and hardly at all in the next. mass: how solid that white is. lb: slope and height of its lumps, lit by the same lines as the heavy lip of src/slab.js. The lumps fall with the water: y + g t^2 / 2 stays the same.
// Its two sides are lit differently and pass into each other round the edge: a hard change drew a straight line along it. Reads the billow tile twice, on the lip only. veil: Nazare's lip has its own white from outside (WATER_FS); from inside the tube the same sheet is thin, green with the light behind it, and streaked with foam only here and there. One read more.
export const CURTAIN_LIP = `
 float mass=0.,veil=0.,deepen=0.;bool in2=back||vS.x>TIP+.5;if(uCurtain>0.&&(cu>.004||vF.y>.02||vE>0.)){float S=vPos.y+.5*uM.z*vS.z*max(vS.z,0.)-uv.x;vec2 p=vec2(uv.y,S)*vec2(.115,.075)+.03*(d2.xy-.5),p2=vec2(uv.y,S)*vec2(.37,.26)+.3,px=dFdx(p),py=dFdy(p),px2=dFdx(p2),py2=dFdy(p2);
  vec3 a=hex(uBil,p,px,py,BIL).xyz,b=hex(uBil,p2,px2,py2,BIL).xyz;float h=a.z*.6+b.z*.4,wide=1.,out1=ss(-.05,.45,vS.z)*(1.-ss(1.2,2.4,vS.y)),up=ss(CREST+2.,TIP-1.,vS.x)*(1.-ss(TIP+5.,TIP+12.,vS.x));
  // The foam builds up over a long way, clear, milky, half white, solid. As a step it was white and turquoise stripes with cut edges
  mass=out1*ss(.30,1.35,up+.80*(f1.b-.55)+1.15*(h-.42)+.17+.36*ss(.6,1.,uCurtain));foam=max(foam*(1.-.45*wide*cu*(1.-mass)*(1.-f1.b)),.98*mass);
  deepen=1.-ss(.36,.68,.7*a.z+.3*b.z); // broad blue-grey hollows in the white, some metres wide
  lb=mix(lb,vec3(((a.xy-.5)*2.6+(b.xy-.5)*1.9)*vec2(1,-1),ss(.10,.66,h)),max(mass,mix(.6*ss(0.,.3,vE),ss(.02,.3,vF.y+vE),back?1.:ss(TIP-6.,TIP+6.,vS.x))));}
 if(uT.w>.5&&in2&&vF.y>.02){float on=ss(.02,.3,vF.y)*(1.-ss(.3,1.,vS.y)),torn=ss(.25,.95,vE+.5*(f2.a-.45));vec2 q=vUV.yx/uM.z,ex=ux.yx/uM.z,ey=uy.yx/uM.z;const vec2 k=vec2(1.9,.16);float s=hex(uFoam,q*k+.2,ex*k,ey*k,FOAM).a*.7+f1.b*.45;
  veil=on*(1.-torn);foam=mix(foam,mix(.03,.66,ss(.46,.74,s)),veil);}
`;
