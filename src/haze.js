// Air between the eye and the land. The same for the near ground and the hills, so they meet, and it fades to the sky's own colour at the horizon.
// Distance over which about two thirds of the contrast goes, from the break's haze: 21 km at 0.35, 9 km at 0.62. Chosen by eye. Blue goes first. Needs SKY_FN.
// The haze is a layer that thins with height, so what counts is its mean between the two ends of the line of sight: from high up one looks through little of it. LAYER gives that mean; a, b: heights of the ends, H: the height over which it falls to 37%.
// Over the land H is 1800 m. The salt haze and spray just above the water is much lower, 150 m, also chosen by eye.
export const LAYER = 'float layer(float a,float b,float H){float p=max(min(a,b),0.)/H,d=abs(a-b)/H;return exp(-p)*(d<1e-3?1.-.5*d:(1.-exp(-d))/d);}';
export const HAZE = LAYER + `
vec3 haze(vec3 c,vec3 V,float dist,float y){float k=dist/(6e4*exp(-3.*uSkyP.x))*layer(y,y+V.y*dist,1800.);vec3 T=exp(-k*vec3(.78,1.,1.3));return c*T+skyBase(normalize(vec3(-V.x,.02,-V.z)))*(1.-T);}`;
