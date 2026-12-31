// Air between the eye and what it sees: the same for the near ground, the hills and the water, so they meet, and it fades to the sky's own colour at the horizon. Needs SKY_FN.
// Two layers that thin with height, so what counts of each is its mean between the two ends of the line of sight: from high up one looks through little of it. LAYER gives that mean; a, b: heights of the ends, H: the height over which it falls to 37%.
// Dry haze, 1800 m: two thirds of the contrast goes over 21 km at a haze of 0.35, 9 km at 0.62. Salt just above the water, 150 m: over 12 km and 9 km. Distances and heights chosen by eye. Blue goes first.
// AIR: what is left of the light, for the break's haze h. HAZE: the colour with the air in front of it; V points to the eye, y is the height of the point.
export const LAYER = 'float layer(float a,float b,float H){float p=max(min(a,b),0.)/H,d=abs(a-b)/H;return exp(-p)*(d<1e-3?1.-.5*d:(1.-exp(-d))/d);}';
export const AIR = LAYER + `
vec3 clearness(float h,float dist,float a,float b){return exp(-dist*(layer(a,b,1800.)/(6e4*exp(-3.*h))+layer(a,b,150.)/mix(16000.,5200.,h))*vec3(.78,1.,1.3));}`;
export const HAZE = AIR + `
vec3 haze(vec3 c,vec3 V,float dist,float y){if(dist*(exp(3.*uSkyP.x)/6e4+1./mix(16000.,5200.,uSkyP.x))<.0019)return c;/* no layer is thicker than at its foot: so near T.r is above .9985 whatever the heights, and need not be worked out */vec3 T=clearness(uSkyP.x,dist,y,y+V.y*dist);if(T.r>.9985)return c;float dn=smoothstep(.45,.95,V.y);vec3 hz=skyBase(normalize(vec3(-V.x,.012,-V.z)));if(dn>0.)hz=mix(hz,skyBase(normalize(vec3(uSun.z,.012,-uSun.x))),dn);return mix(hz,c,T);}`; // the haze has the sky's own colour, not that of land behind it; seen straight down it is lit from all round, so there it is that of the sky across from the sun
