// The tiled floor of Doug's Ditch, seen through the water. Only the water program built for that place has it (src/settled.js), so the others neither hold nor pay for it. It takes the place of the ground's colour (one or two picture reads) and reads none.
// TILES[key] goes to the shader in the numbers of the kelp, which this place has not: a point of the middle line x z, the line to hold (layLine), and the way of the canal x | z, and how deep it is, m. Set by src/life/ditch.js.
export const TILES = { ditch: [0, 0, 0, 0, 1, 0, 0, 0] };
export const layTiles = (key, at, way, depth) => { TILES[key] = [at[0], at[1], TILES[key]?.[2] || 0, way[0], way[1], depth, TILES[key]?.[6] || 0, 0]; };
// The first spare kelp number switches on a grid carried by the surface.
export const layInk = (key, on) => { if (key === 'ditch') TILES[key][6] = on ? 1 : 0; };
// The line to hold: y, m over still water, or null for none. It goes in the number the kelp has no use for, with 100 m added, as 0 is no line
export const layLine = (key, y) => { TILES[key][2] = y === null ? 0 : 100 + y; };
// Long soft reflections, then the small facets on the inclined face. d3 is already filtered for
// this pixel. near3 fades to zero in the distance or when Fine ripples and sparks is off.
// Give the single fine detail sample a slightly longer wavelength in this
// sheltered pool. Small ripples remain legible at the riding camera distance.
const RIPPLE_SCALE = ['(uv-.4*lee*t)*.95*lk,ux*.95*lk,uy*.95*lk', 'ditchUV(vPos)-.06*lee*t,ditchUV(gx),ditchUV(gy)'];
const MIRROR = `
 float sk=silk(vPos.xz,uT.x)*(1.-.75*ss(.72,1.,vPos.y/uM.z))*(1.-.6*ss(.55,.9,1.-Nw.y));
 refl*=mix(vec3(1),vec3(.74,1.,1.),wall);
 F=clamp(F*(1.-.15*wall)*(1.+.80*sk)+.15*wall*max(sk,0.),0.,1.);
 F=ditchSheen(F,d3.xyz,vec2(dot(V,vT),dot(V,Tz)),wall*near3*ss(.08,.44,Nw.y),refl,uHor)`;
// The bottom is level and goes on for ever: no map is read for it, and none ends
export const tiled = fs => [RIPPLE_SCALE, ['floorAlbedo(g,q,lod)', 'tiles(q,lod,1.-(1.-ss(.08,.42,sqrt(max(0.,1.-Nw.y*Nw.y))))*(1.-ss(4.5,8.,depth)),.012*depth)'] /* only the lanes go on up the wave: joints as sharp there as on the flat made it a tiled ramp */, ['(V.xz*.75/mv-n.xz*.3)', '(V.xz*.75/mv-normalize(N-calm*rs1.x*relDense(ck)*vT-calm*rs1.y*Tz).xz*(back?-.3:.3)-sway(vPos.xz,uT.x)*min(1.,2.5/max(depth,.1)))'] /* bent by the ripples a board feels, not by the finest: those tore the edges of the lanes to pixels. And everything down there sways a little, more where it is deep: the slow heave that is too low to be seen on the surface itself */, ['(.9*exp(-4.*bow*bow)+.5*exp(-20.*bow*bow)-.6)*.30*sunv*ss(0.,1.2,depth)*exp(-.22*depth-1.6*max(lod+3.,0.))', '.8*mix(.45,1.,ss(3.,11.,dist))*lightNet(q,uT.x)*sunv*ss(0.,.8,depth)*exp(-.10*depth-1.2*max(lod+2.5,0.))'], ['max(dot(vx,vx),dot(vy,vy))*wd*wd<1.)', 'false)'] /* and the next finer ones are not read at all: under the crest they were dark blotches */, ['float wi=calm*', 'float wi=.3*calm*'] /* no wind in the desert: the fine ripples that are only for the light are nearly gone */,  /* smooth water is a mirror: elsewhere a steep face shows its own next ripples more than the sky, here it has none; and nothing roughens the mirror */ ['F*=(1.-.3*frond)*(1.-(uSl.z>0.?.5:.8)*wall)', MIRROR], ['(1.-.5*wall)*uDisc;', 'uDisc;'], ['vec3 c=mix(body,refl,F)', 'if(uKp[1].z>.5)body=ditchInk(body,vUV.zy);vec3 c=mix(body,refl,F)'], [' o=vec4(tone(c),cover);}', ' if(uKp[0].z>0.)c=mix(c,vec3(1.,.27,.02)*(.25*uSunCol*max(dot(Nw,uSun),.15)+.3*uHor+1.1*dot(c,vec3(.2,.5,.3))),.8*levelLine(vPos.y-uKp[0].z+100.,Nw,dist)*(1.-ss(.03,.25,foam))*(1.-ss(-.3,0.,vS.z)));o=vec4(tone(c),cover);}'], ['c=mix(c,fc,(1.-(uSl.x>0.?.35:', 'fc*=froth(.46*f1.r+.32*f2.r+.22*f3.r,.6*f1.b+.4*pn,Nw);c=mix(c,fc,(1.-(uSl.x>0.?.35:'] /* the foam behind the plough has heights: bright tops, blue-green hollows */, ['sig*=1.-.32*seen;', 'sig*=.4;'], ['+.01,Re.z),6.2)', '+.01,Re.z),4.)'], ['(.24+1.17*d1.b+.35*d2.b)', '1.'] /* the light through the crest, without the clouds in the water that lay on it as dark blotches */, ['floorPast(floorMap(vPos.xz))', '0.'], ['floorBroad(floorMap(vPos.xz)).x', '(-uKp[1].y)'], ['floorRead(q,lod)', 'vec4(-uKp[1].y,0.,1.,0.)']].reduce((s, [a, b]) => { if (s.split(a).length !== 2) throw new Error('the water shader has changed: ' + a); return s.replace(a, b); }, fs);
// Pale tiles of half a metre; dark lanes along the canal every 6 m and a dark row across every 10 m, by which one sees depth and speed. wide: metres to a pixel; what is finer than that goes over into its mean
// silk: long soft streaks up the face, as the last smoothed-out ripples of glassy water leave them: they stand over the ground, as the water does, and the wave runs through under them. They only change how much sky the surface mirrors. By eye
// The net is finer over a shallow floor, as in a real pool, and dimmer close to the eye, where it was a pattern of its own
// froth: how much light foam gives back: h, broad: its fine and its broad heights, some 10 cm and half a metre, lit by the sun from their slopes; low places are thin and show the water. By eye
// lightNet: the bright moving net of a sunny pool, no picture read: lines where a sum of sines is nought, twice bent, in two sizes; the mean is taken off, so the floor gets no brighter for it. By eye, not worked out from the ripples above
// levelLine: how much of the line to hold is in this pixel: a level line round the face, 5 cm wide, half of that near the eye, where it cut through the finest water, and at least a pixel or so. It takes light and shade from the water under it. It ends where the face is too steep to ride, before the tube: it ran on over the lip like a fault in the drawing. Only on the slope toward the shore, or all of the flat water would be of it where it lies at the level of the canal
export const TILES_GLSL = `
vec2 ditchUV(vec3 p){return vec2(.36*(p.x-.62*p.y),.16*p.z);}
// A metre grid on the water at rest. The tank tracks the original x of the
// surface parcel even around the lip. Keep its slice z (no lateral drift).
// Slightly wandering filaments with a dense core and a diffuse skirt.
// Both scales use the original mark, so a patch stays with its square.
vec3 ditchInk(vec3 water,vec2 marks){
 vec2 p=marks-uKp[0].xy,a=vec2(uKp[0].w,uKp[1].x);
 vec2 grid=vec2(dot(p,a),p.x*a.y-p.y*a.x);
 vec2 w=max(fwidth(grid),vec2(.003));
 vec2 cloud=sin(grid.yx*vec2(5.4,6.8)+grid*vec2(2.3,-3.4));
 vec2 curl=sin(grid.yx*vec2(21.3,18.5)+grid*vec2(-8.1,9.3)+2.8*cloud.yx);
 vec2 d=fract(grid+.5+.013*cloud+.006*curl)-.5;
 vec2 h=.024+.008*cloud.yx+.005*curl;
 // The footprint broadens each line and dilutes the pigment when distant.
 vec2 q=d/(h+.42*w);
 vec2 dye=(1.-smoothstep(vec2(.065),vec2(.32),w))/(1.+q*q+11.*w);
 float k=dye.x+dye.y-dye.x*dye.y;
 vec3 ink=vec3(.41,.002,.071)*(.18+min(1.25,dot(water,vec3(.45,1.,.75))));
 return mix(water,ink,k);
}
 // An edge tipping away mirrors more sky, its other side less. A little height breaks
// the glints up along their ridges. By eye, confined to reflected light.
float ditchSheen(float f,vec3 fine,vec2 view,float strength,inout vec3 light,vec3 sky){
 float facet=.8*dot(fine.xy-.5,view)+.65*(fine.z-.5);
 float hi=ss(.13,.38,facet);
 light=mix(light,sky,.72*strength*hi);
 return f+strength*(.31*(1.-f)*hi-.25*f*ss(.07,.34,-facet));
}
float levelLine(float d,vec3 N,float far){float s=sqrt(max(0.,1.-N.y*N.y)),w=max(fwidth(d),1e-5),h=max(.6*w,mix(.012,.025,ss(5.,16.,far))*s);return (1.-ss(h-.5*w,h+.9*w+.006*s,abs(d)))*ss(.08,.2,s)*(1.-ss(.48,.70,s))*step(0.,N.x)*step(0.,N.y)*ss(2.,6.,far);}
vec2 sway(vec2 p,float t){return .013*vec2(sin(1.1*p.y+.4*p.x+.9*t)+sin(.7*p.x-.6*t),sin(1.3*p.x-.5*p.y-.8*t)+sin(.8*p.y+.7*t));}
vec3 froth(float h,float broad,vec3 N){vec3 a=dFdx(vPos),b=dFdy(vPos),u=cross(b,N),v=cross(N,a);float d=dot(a,u),px=max(length(a),length(b)),fi=.025*(1.-ss(.006,.02,px)),br=.5*(1.-ss(.05,.2,px));vec3 g=(d<0.?-1.:1.)*((dFdx(h)*fi+dFdx(broad)*br)*u+(dFdy(h)*fi+dFdy(broad)*br)*v)/max(abs(d),1e-8);g*=min(1.,.7/max(length(g),1e-4));
 float l=dot(normalize(N-g),uSun)/max(dot(N,uSun),.25),n=1.-ss(.05,.2,px);return mix(vec3(.50,.70,.77),vec3(1.05),ss(.22,.62,h+.35*(broad-.5)))*mix(1.,clamp(.30+.70*l,.35,1.25),n);}
float netLines(vec2 a,float t){a+=1.3*sin(a.yx*vec2(.37,.41)+vec2(.5,-.4)*t);a+=.6*sin(a.yx*vec2(1.1,.9)+vec2(-.8,.9)*t);float f=sin(a.x)+sin(a.y);return exp(-7.*f*f);}
float silk(vec2 p,float t){vec2 d=p-uKp[0].xy,a=vec2(uKp[0].w,uKp[1].x);float s=dot(d,a),q=d.x*a.y-d.y*a.x,w=fwidth(s),x=s+.35*sin(.45*q+.21*t)+.15*sin(1.1*q-.3*t+.8*s);
 vec3 g=.5+.5*sin(vec2(1.3*q+2.*sin(.43*s)+.17*t,.8*q-.9*s+1.7*sin(.7*q+.31*s)).xyx*vec3(1.,1.,1.9)+vec3(0.,1.9,4.1)+x*vec3(.9,.5,2.3)); // where each of the three sizes is there at all: gaps, and no two of one length
 return .42*sin(1.7*x+1.6*sin(.61*x+.13*t))*g.x*(1.-ss(.6,1.8,w))+.55*sin(5.3*x+1.9*sin(1.37*x-.2*t)+.5*q)*g.y*g.y*(1.-ss(.2,.6,w))+.45*sin(13.1*x+2.1*sin(3.1*x+.3*t)-.7*q)*g.z*g.x*(1.-ss(.08,.24,w));}
float lightNet(vec2 p,float t){t*=.6;p*=clamp(25./(uKp[1].y*uKp[1].y),1.,1.55);float a=netLines(p*4.6,t),b=netLines(mat2(.8,.6,-.6,.8)*p*7.3,t);return .7*a+.4*b+1.1*a*b-.386;}
float tileLine(float x,float every,float half_,float wide){x=abs(fract(x/every+.5)-.5)*every;return mix(clamp((half_+.5*wide-x)/wide,0.,1.)*min(1.,2.*half_/wide),2.*half_/every,ss(.35,.8,wide/every));}
vec3 tiles(vec2 p,float lod,float off,float soft){vec2 d=p-uKp[0].xy,a=vec2(uKp[0].w,uKp[1].x);float s=dot(d,a),q=d.x*a.y-d.y*a.x,w=max(exp2(lod),.004)*1.2;vec2 k=floor(vec2(s,q)*2.);k-=floor(k/64.)*64.;float r=fract(sin(k.x*12.9898+k.y*78.233)*43758.5453)-.5;
 vec3 c=vec3(.40,.42,.38)*(1.+.13*r*(1.-ss(.1,.6,w))*(1.-off));c*=1.-.42*(1.-off)*max(tileLine(s,.5,.011,w),tileLine(q,.5,.011,w));return mix(c,vec3(.03,.13,.17),.92*max(tileLine(q,6.,.17,w+soft),tileLine(s,10.,.17,w+soft)));}`;
