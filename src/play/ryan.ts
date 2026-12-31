// Florida Ryan: young, brown from the sun, wet dark curls with light tips, a blue rash guard with bone sides and a small sun on the chest. Our own face; not a portrait of anyone.
import { Shape, ss, MOODS } from './body.js';
import { norm } from '../math.js';
import { M, maker, rash, lids, ears, neck, bodyWith, browOf, local, h, HC, smin, PLACES, TOOLS, skinPaint, eyePaint, teethPaint, strands, lycra } from './person.js';
import { createStrip } from './theirs.js';
// Light on his feet, leaning in, elbows a little out, quicker than Doug.
export const way = { deep: 1.3, quick: 1.5, tall: 0.10, back: -0.02, out: 0.03, high: 0.02, fwd: 0.05, knees: 0.06, low: 0.02, lie: -0.009, pace: 1.12, chin: 0.02, easy: { front: [0.38, 0.12, 0.44], rear: [-0.14, 0.10, 0.52], turn: 0.10, bow: 0.16 } }; // bent forward and keen, the front hand where he wants to go
export const moods = { calm: { ...MOODS.calm, in: 0.62, smile: 0.42, lid: 0.30, out: 0.08 } };
const trunk = (s: Shape) => s.group([0, 1.2, 0.05], 0.52).ball([-0.012, 1.295, 0], [0.114, 0.205, 0.166], 0.05).cone([-0.03, 1.400, 0], [-0.016, 1.412, 0.156], 0.080, 0.066, 0.06)
  .ball([0.062, 1.335, 0.074], [0.052, 0.056, 0.084], 0.045).ball([0.014, 1.100, 0], [0.098, 0.150, 0.138], 0.09).cone([-0.062, 1.34, 0.100], [-0.045, 1.14, 0.082], 0.062, 0.056, 0.06).cone([-0.02, 1.33, 0.135], [-0.01, 1.17, 0.112], 0.055, 0.045, 0.06).ball([-0.010, 0.962, 0], [0.106, 0.110, 0.158], 0.07);
const BODY = bodyWith(trunk, 0.0035, 0.065);
// Head: a straight nose, flat cheeks over a square jaw, a full lower lip.
const HEAD = neck(ears(lids(new Shape().group(h(0, 0, 0), 0.2).ball(h(-0.014, 0.027, 0), [0.096, 0.077, 0.0755], 0.02).ball(h(0.018, 0.034, 0), [0.064, 0.064, 0.064], 0.05).ball(h(0.026, -0.030, 0), [0.057, 0.078, 0.056], 0.03)
  .cone(h(-0.010, -0.050, 0.047), h(0.056, -0.098, 0.022), 0.0175, 0.0185, 0.040).ball(h(0.0715, -0.1010, 0), [0.0185, 0.0175, 0.0270], 0.022).ball(h(0.026, -0.092, 0), [0.050, 0.018, 0.040], 0.03)
  .cone(h(0.056, -0.018, 0.0465), h(0.012, -0.010, 0.0640), 0.0130, 0.0100, 0.030).ball(h(0.058, -0.044, 0.034), [0.022, 0.030, 0.021], 0.035)
  .cone(h(0.0750, 0.033, 0.008), h(0.060, 0.036, 0.043), 0.0105, 0.0085, 0.022).ball(h(0.055, 0.050, 0.008), [0.031, 0.033, 0.034], 0.05)
  .ball(h(0.084, 0.0085, 0.0315), [0.0155, 0.0125, 0.0175], 0.016, 1)
  .cone(h(0.0785, 0.022, 0), h(0.1040, -0.022, 0), 0.0068, 0.0088, 0.012).ball(h(0.1035, -0.0275, 0), [0.0112, 0.0095, 0.0100], 0.009).ball(h(0.0920, -0.0312, 0.0110), [0.0105, 0.0078, 0.0064], 0.008).ball(h(0.0965, -0.0395, 0.0064), [0.0058, 0.0038, 0.0034], 0.003, 1)
  .cone(h(0.0790, -0.052, 0), h(0.0700, -0.055, 0.020), 0.0140, 0.0120, 0.018).ball(h(0.0860, -0.0585, 0.006), [0.0068, 0.0048, 0.0120], 0.007).cone(h(0.0838, -0.0755, 0), h(0.0725, -0.0715, 0.019), 0.0102, 0.0066, 0.010)
  .ball(h(0.080, -0.0655, 0), [0.022, 0.0034, 0.021], 0.004, 1)), 0.0765), 0.063);
// Hair: swept back from the brow in wet waves, over the ears, loose at the nape.
const hairline = (x: number, y: number, z: number) => { const [X, Y, Z] = local(x, y, z), low = X > 0.030 ? 0.057 + 0.26 * (X - 0.030) - 0.7 * Math.max(0, Z - 0.038) : X > 0.008 ? 0.067 * ss(0.004, 0.032, X) - 0.010 - 0.7 * Math.max(0, Z - 0.038) * ss(0.008, 0.030, X) : X > -0.026 ? 0.014 : -0.088, ear = Math.hypot((X + 0.004) / 0.022, (Y + 0.004) / 0.034) - 1; return Math.min(Y - low, Z > 0.05 ? ear * 0.02 : 1); };
const LOCKS = new Shape(); for (const [z, x, y, l, o] of [[0.012, -0.088, -0.050, 0.060, -0.020], [0.036, -0.078, -0.056, 0.066, -0.014], [0.055, -0.058, -0.052, 0.060, -0.004], [0.068, -0.036, -0.034, 0.052, 0.004]]) LOCKS.cone(h(x, y + 0.03, z), h(x + o * 0.3, y - l * 0.55, z * 1.05), 0.020, 0.014, 0.012).cone(h(x + o * 0.3, y - l * 0.55, z * 1.05), h(x + o * 1.7, y - l * 0.90, z * 1.16), 0.0135, 0.004, 0.006);
const QUIFF = new Shape().ball(h(0.034, 0.092, 0), [0.046, 0.022, 0.050], 0.03).ball(h(-0.030, 0.104, 0), [0.056, 0.020, 0.058], 0.03).ball(h(-0.090, 0.034, 0), [0.030, 0.056, 0.058], 0.03);
const waves = (x: number, y: number, z: number) => { const [X, Y] = local(x, y, z), a = Math.atan2(z, Y + 0.02), b = Math.sin(X * 66 + 2.4 * Math.sin(a * 3 + 1) + Y * 42); return 0.0085 * Math.abs(Math.sin(a * 9 + 0.75 * b)) + 0.0026 * b - 0.0035; };
const hairField = (x: number, y: number, z: number) => { const k = hairline(x, y, z), d = smin(Math.min(HEAD.d(x, y, z), 0.07) - 0.019 * ss(-0.003, 0.022, k), Math.min(QUIFF.d(x, y, z), 1), 0.03); return Math.min(d, smin(d, LOCKS.d(x, y, z), 0.012)) + 0.004 * (1 - ss(-0.008, 0.002, k)) + waves(x, y, z) * ss(0.0, 0.016, k + 0.004 + (y < HC[1] - 0.04 ? 0.02 : 0)) - 0.002; };
const brows = browOf(HEAD, [[0.087, 0.0375, 0.0100, -0.0004], [0.086, 0.0390, 0.0165, 0.0000], [0.081, 0.0415, 0.030, 0.0002], [0.066, 0.0340, 0.0480, 0.0010]], [0.0026, 0.0042, 0.0043, 0.0032]);
const top = rash(BODY, HEAD);
const made = maker({ BODY, HEAD, hairline, wry: true, seed: 5, brows, top, hair: { field: hairField, box: [[-0.15, 0.140], [1.485, 1.79], 0.118], free: (x, y, z) => LOCKS.d(x, y, z) < 0.004 && y < HC[1] - 0.05 && x < HC[0] - 0.02 ? 0.004 - LOCKS.d(x, y, z) : -1, comb: p => p[1] > HC[1] + 0.04 ? norm([-1, 0.15, 0.2 * Math.sin(p[2] * 80)]) : norm([-0.45, -0.85, 0.35 * Math.sign(p[2])]), tips: 260, tip: 0.013, step: 0.0095, most: [3850, 550] } });
export const { build, solid, LEVELS } = made; export { BODY, HEAD };
const { HCG, SHG, AXG, WRG } = PLACES;
export const paint = TOOLS + skinPaint({ light: '#c99a7a', tan: '#b98261', lip: '#a35a4a', flush: 0.45, stubble: 0.34, stub: '#3a281e', freckle: 0.18, down: 0.30, downCol: '#5b3a24', lines: 0 }) + `
void look(int m,vec3 p,vec3 n,float px,bool front,inout Surf s){vec3 q=p-${HCG},a=vec3(p.xy,abs(p.z));float z=a.z,mid=1.-ss(.003,.012,px),fine=1.-ss(.0006,.003,px),e=max(px,.0006);
 if(m==0)body(p,n,px,s);
 else if(m==1){float ang=abs(atan(z,p.x+.01)),al=dot(a-${SHG},${AXG}),torso=1.-ss(.0,.006,al-.012+.0*z)*step(.17,z);vec3 blue=#17489a,bone=#efe5cc,navy=#0f2340,c=blue;
  float under=ss(1.24,1.24+e*8.,ang)*(1.-ss(1.98,1.98+e*8.,ang))*ss(1.372,1.366,p.y+.0*z)*step(z,.262-.35*max(0.,p.y-1.30));c=mix(c,bone,under);c=mix(c,navy,max(band(1.23,.014,ang,e*7.),band(1.99,.014,ang,e*7.))*ss(1.372,1.366,p.y)*step(z,.262));
  /* one flat shape, big enough to read as a print from afar: half a sun with broad rays, coming up */vec2 u=vec2(p.z+.004,p.y-1.292)/.074;float k=e/.074,r=length(u),an=atan(u.x,max(u.y,1e-4)),ray=ss(.10,-.10,abs(fract(an*1.5915+.5)-.5)*2.-.50),wv=u.y+.05*sin(u.x*3.4);c=mix(c,bone,step(0.,p.x)*ss(-k,k,wv)*max(ss(.64+k,.64-k,r),ray*ss(.72-k,.72+k,r)*ss(1.+k,1.-k,r)));
  float cuff=step(.40,z)*ss(-.030-e,-.030+e,dot(a-${WRG},vec3(.155,-.722,.674))),low=ss(.949+e,.949-e,p.y)*step(z,.25);c=mix(c,navy,max(cuff,low));
  float seam=band(.004,.0010,al,e)*step(.17,z)*step(z,.30);c*=1.-.35*seam;s.h-=.0006*seam;${lycra.replace('if(!front)', 's.col=c*cl;if(!front)')}}
 else if(m==2){float side=p.x+.004,y=p.y-.72;vec3 c=#1a1f2b;float ln=ss(.12,.15,z),w=side+.014*sin(p.y*16.);c=mix(c,#17489a,band(.0,.020,w,e)*ln);c=mix(c,#efe5cc,band(.026,.0024,w,e)*ln);c=mix(c,#10141d,ss(.604+e,.604-e,p.y));s.col=c*(.92+.12*noise(p*70.));s.rough=.80;s.f0=.026;s.h+=.00004*sin((p.y+p.z)*4200.)*(1.-ss(.0002,.0007,px))+.0009*noise(p*vec3(40,24,40))*mid;if(!front)s.col*=.6;}
 else if(m==3){bool brow=q.x>.045&&q.y<.058&&q.y>.018&&z<.066;float g=sign(p.z);vec3 d=brow?normalize(vec3(-.25,.2,g)):q.y>.045?normalize(vec3(-1.,.35*sin(q.x*50.+p.z*30.),.30*sin(q.x*62.+3.*g))):normalize(vec3(-.55,-.80,.30*sin(q.y*85.))),lo=#1c110c,hi=#4b3021;
  ${strands('float sun=brow?0.:ss(.50,.78,noise(vec3(p.z*170.+9.*sin(q.x*50.),q.x*22.+q.y*19.,2.)))*(.35+.65*max(ss(.075,.105,q.y),ss(-.05,-.09,q.y)));lo=mix(lo,#3a2415,sun*.7);hi=mix(hi,#8f6238,sun*.8);if(brow){lo=#1e130d;hi=#3b271b;}', 1)}}
 else if(m==10){s.col=#0f2340*(.92+.1*noise(p*90.));s.rough=.6;s.f0=.03;s.h=.0002*sin(atan(p.z,p.x+.01)*150.)*fine;}
 else if(m==4)${eyePaint('#5a4426', '#23170c')}
 else ${teethPaint}
}`;
export const keep = (gl: WebGL2RenderingContext) => createStrip(gl);
