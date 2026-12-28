// Fabriel: tall and lean, from a cold grey-green coast. Dark hair blown back, a trimmed beard and a small moustache, a wetsuit in ink with a slanting cobalt chest, and an orange duck under his feet. Our own face; not a portrait of anyone.
import { Shape, ss, MOODS } from './body.js';
import { norm } from '../math.js';
import { M, maker, rash, tights, lids, ears, neck, bodyWith, browOf, onHead, local, h, HC, smin, PLACES, TOOLS, skinPaint, eyePaint, teethPaint, strands, lycra } from './person.js';
// Upright and unhurried: long arms held low, the chin up.
export const way = { tall: 0.14, back: -0.01, out: -0.01, high: -0.03, fwd: 0.02, knees: 0.02, low: 0.0, pace: 0.94, chin: 0.04 };
export const moods = { calm: { ...MOODS.calm, in: 0.30, out: 0.42, smile: 0.55, lid: 0.36 } };
const trunk = s => s.group([0, 1.2, 0.05], 0.52).ball([-0.012, 1.300, 0], [0.108, 0.205, 0.160], 0.05).cone([-0.03, 1.402, 0], [-0.016, 1.412, 0.154], 0.076, 0.062, 0.06)
  .ball([0.056, 1.335, 0.070], [0.050, 0.056, 0.082], 0.045).ball([0.010, 1.100, 0], [0.095, 0.152, 0.130], 0.09).cone([-0.062, 1.34, 0.096], [-0.045, 1.14, 0.076], 0.058, 0.052, 0.06).ball([-0.010, 0.962, 0], [0.104, 0.110, 0.154], 0.07);
const BODY = bodyWith(trunk, 0.0010, 0.062, 0.040);
// Head: long, with high cheekbones, hollow cheeks, a strong nose with a small bump, a narrow chin.
const HEAD = neck(ears(lids(new Shape().group(h(0, 0, 0), 0.2).ball(h(-0.014, 0.030, 0), [0.096, 0.080, 0.0740], 0.02).ball(h(0.018, 0.040, 0), [0.064, 0.066, 0.062], 0.05).ball(h(0.026, -0.032, 0), [0.057, 0.082, 0.052], 0.03)
  .cone(h(-0.010, -0.050, 0.044), h(0.056, -0.104, 0.016), 0.0165, 0.0170, 0.040).ball(h(0.0725, -0.1060, 0), [0.0180, 0.0180, 0.0215], 0.022).ball(h(0.026, -0.094, 0), [0.050, 0.018, 0.036], 0.03)
  .cone(h(0.056, -0.012, 0.0465), h(0.012, -0.006, 0.0640), 0.0135, 0.0100, 0.026).ball(h(0.056, -0.050, 0.030), [0.020, 0.030, 0.018], 0.035)
  .cone(h(0.0760, 0.033, 0.008), h(0.061, 0.036, 0.043), 0.0108, 0.0088, 0.022).ball(h(0.055, 0.054, 0.008), [0.031, 0.036, 0.034], 0.05)
  .ball(h(0.084, 0.0085, 0.0315), [0.0155, 0.0125, 0.0175], 0.016, 1)
  .cone(h(0.0800, 0.024, 0), h(0.0945, 0.002, 0), 0.0066, 0.0072, 0.012).cone(h(0.0945, 0.002, 0), h(0.1065, -0.027, 0), 0.0072, 0.0082, 0.018).ball(h(0.1040, -0.0310, 0), [0.0112, 0.0092, 0.0092], 0.009).ball(h(0.0925, -0.0335, 0.0105), [0.0110, 0.0074, 0.0060], 0.008).ball(h(0.0975, -0.0412, 0.0058), [0.0044, 0.0028, 0.0026], 0.003, 1)
  .cone(h(0.0790, -0.053, 0), h(0.0700, -0.056, 0.020), 0.0138, 0.0118, 0.018).ball(h(0.0855, -0.0590, 0.006), [0.0062, 0.0042, 0.0120], 0.007).cone(h(0.0832, -0.0752, 0), h(0.0722, -0.0712, 0.019), 0.0096, 0.0062, 0.010)
  .ball(h(0.080, -0.0655, 0), [0.022, 0.0034, 0.021], 0.004, 1)), 0.0755), 0.061);
// Hair: full on top and blown back to one side, short at the sides and the nape.
const hairline = (x, y, z) => { const [X, Y, Z] = local(x, y, z), low = X > 0.030 ? 0.066 + 0.24 * (X - 0.030) - 0.55 * Math.max(0, Z - 0.034) : X > 0.010 ? 0.066 * ss(0.006, 0.032, X) - 0.012 - 0.5 * Math.max(0, Z - 0.034) * ss(0.010, 0.030, X) : X > -0.026 ? 0.012 : -0.066, ear = Math.hypot((X + 0.004) / 0.022, (Y - 0.004) / 0.036) - 1; return Math.min(Y - low, Z > 0.05 ? ear * 0.02 : 1); };
const MANE = new Shape(); for (const [z, y, r] of [[-0.054, 0.088, 0.018], [-0.032, 0.108, 0.022], [-0.006, 0.119, 0.025], [0.022, 0.115, 0.024], [0.048, 0.095, 0.018]]) MANE.cone(h(0.058, y - 0.016, z * 0.86 - 0.004), h(0.018, y + 0.010, z * 1.02 + 0.004), r * 0.72, r, 0.012).cone(h(0.018, y + 0.008, z * 1.02 + 0.004), h(-0.066, y - 0.006, z * 0.95 + 0.010), r, r * 0.95, 0.012).cone(h(-0.066, y - 0.006, z * 0.95 + 0.010), h(-0.106, y - 0.052, z * 0.75 + 0.012), r * 0.95, r * 0.42, 0.012);
const waves = (x, y, z) => { const [X, Y] = local(x, y, z), a = z * 95 + 1.1 * Math.sin(X * 38 + 0.7) + 14 * X; return 0.0026 * Math.cos(a * 1.9) + 0.0012 * Math.sin(a * 3.1 + X * 50 + Y * 30); };
const hairField = (x, y, z) => { const k = hairline(x, y, z), top = ss(0.030, 0.062, y - HC[1]), d = Math.min(HEAD.d(x, y, z), 0.07) - (0.0085 + 0.0060 * top) * ss(-0.003, 0.020, k); return smin(d, MANE.d(x, y, z), 0.014) + 0.004 * (1 - ss(-0.008, 0.002, k)) + waves(x, y, z) * (0.30 + 0.70 * top) * ss(0.0, 0.016, k + 0.004); };
const brows = browOf(HEAD, [[0.087, 0.0365, 0.0095, -0.0002], [0.086, 0.0390, 0.0170, 0.0002], [0.081, 0.0420, 0.031, 0.0004], [0.066, 0.0340, 0.0490, 0.0010]], [0.0026, 0.0040, 0.0038, 0.0027]);
// A small moustache; the rest of the beard is so short that it is painted.
const more = async (put, { fine, g }) => { const { skin, lines } = await import('./body.js'), on = onHead(HEAD), P = [[0.090, -0.0490, 0.0010], [0.088, -0.0500, 0.0110], [0.082, -0.0545, 0.0205], [0.074, -0.0660, 0.0270]].map(p => on(...p, 0.0004)), R = [0.0022, 0.0034, 0.0032, 0.0014], S = new Shape(); for (let i = 1; i < P.length; i++) S.cone(P[i - 1], P[i], R[i - 1], R[i], 0.005); const f = (x, y, z) => S.d(x, y, z) + 0.0007 * Math.sin(z * 900 + y * 500), c = 0.0040 * g; put(M.hair, skin(f, lines(HC[0] + 0.056, HC[0] + 0.104, c), lines(HC[1] - 0.076, HC[1] - 0.040, c * 0.8), lines(-0.034, 0.0345, c), 1), f, { tag: () => 'head', face: true, most: fine ? 520 : 90 }); };
const legs = tights(BODY), top = rash(BODY, HEAD, { over: legs.field, low: 0.962, collar: 1.496 });
const made = maker({ BODY, HEAD, hairline, wry: true, seed: 7, teeth: -0.0715, brows, top, legs, more, hair: { field: hairField, box: [[-0.150, 0.125], [1.52, 1.815], 0.112], comb: p => norm([-0.9, 0.25, 0.3 + 0.2 * Math.sin(p[2] * 90)]), tips: 200, tip: 0.012, step: 0.0095, most: [3000, 480] } });
export const { build, solid, LEVELS } = made; export { BODY, HEAD };
const { HCG, SHG, AXG, WRG } = PLACES;
export const paint = TOOLS + skinPaint({ light: '#d3a283', tan: '#c08a68', lip: '#a65f50', flush: 0.42, stubble: 0.80, stub: '#2c1a12', freckle: 0.10, down: 0.40, downCol: '#3c2418', lines: 0.16, extra: '{float jw=ss(-.050,-.066,q.y+.30*max(0.,.035-q.x))*ss(-.128,-.112,q.y)*ss(-.004,.010,q.x)*(1.-ss(.011,.006,abs(q.y+.0725))*ss(.028,.022,z)*step(.06,q.x));c=mix(c,#24150e,.42*jw*(.55+.45*ss(.35,.65,noise(vec3(p.x*700.,p.y*260.,p.z*700.)))));}' }) + `
void look(int m,vec3 p,vec3 n,float px,bool front,inout Surf s){vec3 q=p-${HCG},a=vec3(p.xy,abs(p.z));float z=a.z,mid=1.-ss(.003,.012,px),fine=1.-ss(.0006,.003,px),e=max(px,.0006);
 vec3 ink=#141a28,cobalt=#1c4fa8,bone=#efe5cc,red=#c0281f;
 if(m==0)body(p,n,px,s);
 else if(m==1||m==2){float al=dot(a-${SHG},${AXG}),hand=dot(a-${WRG},vec3(.155,-.722,.674)),arm=step(.17,z)*ss(-.004-e,-.004+e,al),v=p.y-1.262-.34*p.z+.55*p.z*p.z*sign(p.z);vec3 c=ink;
  c=mix(c,red,ss(-.052-e,-.052+e,v));c=mix(c,bone,ss(-.022-e,-.022+e,v));c=mix(c,cobalt,ss(.012-e,.012+e,v));
  vec3 u=cobalt;u=mix(u,bone,band(.150,.009,al,e));u=mix(u,red,band(.176,.009,al,e));u=mix(u,ink,ss(.193-e,.193+e,al));u=mix(u,red,step(.40,z)*ss(-.034-e,-.034+e,hand));c=mix(c,u,max(arm,step(.27,z)));
  float w=p.x+.006+.010*sin(p.y*7.),leg=step(p.y,.93)*ss(.10,.13,z);c=mix(c,cobalt,band(0.,.019,w,e)*leg);c=mix(c,bone,band(.0245,.0022,w,e)*leg);
  float knee=ss(.075,.055,length(vec2(p.y-.505,(z-.118)*1.15)))*ss(.0,.03,p.x)*step(p.y,.7),seam=max(band(-.004,.0010,al,e)*step(.17,z)*step(z,.30),band(.962,.0011,p.y,e));c*=1.-.35*seam;s.h-=.0006*seam;s.h+=.0007*knee*step(.5,fract(p.y*95.))*mid;c*=1.-.16*knee;
  ${lycra.replace('if(!front)', 's.col=c*cl;s.rough=.60;if(!front)')}}
 else if(m==3){bool brow=q.x>.045&&q.y<.058&&q.y>.018&&z<.066,lip=q.x>.045&&q.y<-.02;float g=sign(p.z);vec3 d=brow?normalize(vec3(-.25,.2,g)):lip?normalize(vec3(-.3,-.75,g*.8)):q.y>.035?normalize(vec3(-1.,.30*sin(q.x*34.),.26+.22*sin(q.x*40.+2.*g))):normalize(vec3(-.55,-.80,.12*g)),lo=#1a0f0a,hi=#3c2317;
  ${strands('float sun=brow||lip?0.:ss(.52,.80,noise(vec3(p.z*150.+6.*sin(q.x*40.),q.x*18.,2.)))*ss(.05,.09,q.y);hi=mix(hi,#5c3823,sun*.6);if(brow||lip){lo=#180e09;hi=#3d2417;}', 0)}}
 else if(m==10){s.col=ink*(.92+.1*noise(p*90.));s.rough=.6;s.f0=.03;}
 else if(m==4)${eyePaint('#4c5a3c', '#1c2014')}
 else ${teethPaint}
}`;
