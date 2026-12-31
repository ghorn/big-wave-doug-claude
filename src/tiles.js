// The tiled floor of Doug's Ditch, seen through the water. Only the water program built for that place has it (src/settled.js), so the others neither hold nor pay for it. It takes the place of the ground's colour (one or two picture reads) and reads none.
// TILES[key] goes to the shader in the numbers of the kelp, which this place has not: a point of the middle line x z, nothing, and the way of the canal x | z, and how deep it is, m. Set by src/life/ditch.js.
export const TILES = { ditch: [0, 0, 0, 0, 1, 0, 0, 0] };
export const layTiles = (key, at, way, depth) => { TILES[key] = [at[0], at[1], 0, way[0], way[1], depth, 0, 0]; };
// The bottom is level and goes on for ever: no map is read for it, and none ends
export const tiled = fs => [['floorAlbedo(g,q,lod)', 'tiles(q,lod)'], ['(V.xz*.75/mv-n.xz*.3)', '(V.xz*.75/mv-normalize(N-calm*rs1.x*relDense(ck)*vT-calm*rs1.y*Tz).xz*(back?-.3:.3))'] /* bent by the ripples a board feels, not by the finest: those tore the edges of the lanes to pixels */, ['floorPast(floorMap(vPos.xz))', '0.'], ['floorBroad(floorMap(vPos.xz)).x', '(-uKp[1].y)'], ['floorRead(q,lod)', 'vec4(-uKp[1].y,0.,1.,0.)']].reduce((s, [a, b]) => { if (s.split(a).length !== 2) throw new Error('the water shader has changed: ' + a); return s.replace(a, b); }, fs);
// Pale tiles of half a metre; dark lanes along the canal every 6 m and a dark row across every 10 m, by which one sees depth and speed. wide: metres to a pixel; what is finer than that goes over into its mean
export const TILES_GLSL = `
float tileLine(float x,float every,float half_,float wide){x=abs(fract(x/every+.5)-.5)*every;return mix(clamp((half_+.5*wide-x)/wide,0.,1.)*min(1.,2.*half_/wide),2.*half_/every,ss(.35,.8,wide/every));}
vec3 tiles(vec2 p,float lod){vec2 d=p-uKp[0].xy,a=vec2(uKp[0].w,uKp[1].x);float s=dot(d,a),q=d.x*a.y-d.y*a.x,w=max(exp2(lod),.004)*1.2;vec2 k=floor(vec2(s,q)*2.);k-=floor(k/64.)*64.;float r=fract(sin(k.x*12.9898+k.y*78.233)*43758.5453)-.5;
 vec3 c=vec3(.40,.42,.38)*(1.+.13*r*(1.-ss(.1,.6,w)));c*=1.-.42*max(tileLine(s,.5,.011,w),tileLine(q,.5,.011,w));return mix(c,vec3(.03,.13,.17),.92*max(tileLine(q,6.,.17,w),tileLine(s,10.,.17,w)));}`;
