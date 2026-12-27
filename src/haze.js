// Air between the eye and the land. The same for the near ground and the hills, so they meet, and it fades to the sky's own colour at the horizon.
// Distance over which about two thirds of the contrast goes, from the break's haze: 21 km at 0.35, 9 km at 0.62. Chosen by eye. Blue goes first; the air is thinner higher up. Needs SKY_FN.
export const HAZE = `
vec3 haze(vec3 c,vec3 V,float dist,float y){float h=max(y,1.)/1800.,k=dist/(6e4*exp(-3.*uSkyP.x))*(1.-exp(-h))/h;vec3 T=exp(-k*vec3(.78,1.,1.3));return c*T+skyBase(normalize(vec3(-V.x,.02,-V.z)))*(1.-T);}`;
