// The splash you see: a crowd of lit heads of white water, thrown up where the lip lands and out of the roller behind it. docs/SPLASH.md
// Stateless like all spray: each head is launched again and again, and every launch is worked out from the break clock. Drawn from the far end of the wave to the near one, so that nearer heads cover further ones without sorting.
import { SURFACE, NOISE, TONE } from './shaders.js'; import { LM } from './layout.js';
export const CELLS = 96, HEADS = { high: 36, medium: 22, low: 14 }; // cells along the reef line; heads in each
export const CROWD_VS = `#version 300 es
${SURFACE}
${NOISE}
in vec2 aQ;uniform mat4 uVP;uniform vec3 uRight,uUp,uEye,uSun;uniform vec4 uP; // z0 z1 heads-per-cell first cell
uniform float uTorn;uniform vec4 uC;uniform vec2 uAir; // order along z (1 or -1), order across (1 or -1), size, soft: 1 where the wave only crumbles, else 0 | wind
out vec2 vQ;out vec4 vA;out vec4 vB;out float vH;out vec3 vS;out vec3 vZ;out vec2 vR;uniform highp sampler2D uEnv; // vS, vZ: light of the sky from the side of the eye and from above, read off the sky as it is drawn, so that it follows the hour | place on the head | alpha, age, light in the crowd, height over the water in radii | random
vec3 skyOf(vec3 d){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),5.).rgb;}
vec3 foamSky(vec3 s){float g=dot(s,vec3(.3,.5,.2));return mix(s,g*vec3(.95,1.,1.07),.75*ss(-.1,.25,(s.b-s.r)/max(s.b,1e-3)));} // blue light is worn to grey between the bubbles, warm light stays, as on the cloud above
void main(){
 gl_Position=vec4(2,2,2,1);vQ=aQ;vA=vec4(0);vB=vec4(0);vH=0.;vR=vec2(1);float i=float(gl_InstanceID),per=uP.z,cell=uP.w+floor((i+.5)/per),n0=mod(i,per);cell=uC.x>0.?cell:${CELLS - 1}.-cell;float rank=uC.y>0.?n0:per-1.-n0;
 float s=(cell*per+rank)*1.37+uV[1].w*17.13;vec4 g=vec4(h11(s+7.7),h11(s+9.1),h11(s+11.9),h11(s+13.3));vec4 w=uW[1],v=uV[1];float L=w.y,sp=sqrt(9.81*L),z=mix(uP.x,uP.y,(cell+fract(rank*.618034+cell*.414214+.35*g.z))/${CELLS}.);
 J j=clockLite(1,z);if(j.open>(uC.w>0.?.80:.72)||abs(j.amp)<.01||uKind[1].z<2.)return;
 bool lip=uC.w>0.&&h11(s+15.1)<.5;if(lip&&(j.te<.25||j.te>v.z+.7))return; // where the wave only crumbles, half of them sit on the lip itself from the moment it turns white: its outline is a heap, not a sheet. The mesh is too coarse to carry lumps that small
 float P=.80+.25*g.w,n=floor(j.tau/P+g.x),te=(n-g.x)*P,end=te+P;if(!lip&&te<v.z)te=v.z-.04+(uB2.x>0.?.05:.12)*g.y*g.w;float a=te-v.z;float last=uBx.z>.9?9.5:6.;if(a>last||end<te+.12)return; // clock of the launch, and how long after the landing that is; the first of each leaves with the landing
 vec4 h=vec4(h11(s+n*3.7+1.),h11(s+n*5.3+2.),h11(s+n*7.9+3.),h11(s+n*9.1+4.));float k01=(rank+h.x)/per; // 0 at the back of the crowd, 1 in front
 float fresh=1.-ss(.7,1.7,a),burst=.45+1.1*vn2(vec2(z*2.6/L,v.y+9.+te*.7)); // jets go up at different places at different moments
 int col=k01<.35*ss(.25,.9,a)*(uB2.x>0.?.7:1.)?int(CREST)-4+int(28.*k01/.35):int(uB2.x>0.?mix(148.,161.5,k01):mix(mix(149.,144.,ss(.3,1.2,a)),163.+(uSl.x>0.?7.*ss(.7,1.6,a):0.)-7.*uC.w,k01));
 if(lip)col=int(TIP)-11+int(12.*h.x);
 bool jet=!lip&&g.y<mix(.30,.36,uTorn)*mix(fresh,1.-ss(1.2,3.6,a),uTorn);float big=h.y*h.y,size=(jet?mix(.022,.070,big):mix(uB2.x>0.?.070:.045,.150,big))*uC.z*mix(1.2,1.,ss(.4,.9,j.tau-v.z)),life=(.45+.5*h.z)*sqrt(L/10.)*(jet?1.25:1.);
 float fast=h.z*h.z;if(jet)size*=1.-.45*fast;size*=1.-.5*ss(4.5,9.5,a);vec3 v0=jet?vec3((.10+.65*k01+.25*h.w)*sp,(.30+.45*fast)*burst*sp,(g.w-.5)*.4*sp):vec3((.15+.45*k01)*sp,(.06+.26*h.z)*sp,(g.w-.5)*.3*sp);v0*=1.-.5*uC.w;if(lip){size=mix(.025,.055,big);v0=vec3(0);} // soft: the crumbling front keeps its lumps to itself; low down on the flat they lay about like stones: gone there (vR.y)
 float age=(j.tau-te)*w.z;life=jet?min(life,(end-te)*w.z):(end-te)*w.z;if(age<0.||age>life)return;float on=jet?te:j.tau,row=rowOf(on,v.z);vec4 at=atlas0(col,row,j.m);float xm=blendXY(META,row,j.m).x;vec3 p0=vec3(j.xr+L*(xm+at.x),L*j.amp*at.y,z);
 if(lip){j.meta=vec4(blendXY(META,j.row,j.m),0,0);j.rear=-1e5;j.front=1e5;p0.xy=section(j,col,z).p;}else{J b=j;b.te=on;b.row=row;b.crest=j.xr+L*xm;b.meta.yzw=vec3(blendXY(META,row,j.m).y,blendUV(META,row,j.m));vec3 m=billows(b,float(col),p0.xy,z,vec2(1,0),j.tau-on);p0.y+=max(m.x,0.)*(jet?.8:.95);}
 if(jet)v0.xy+=at.zw*sp*vec2(.55,.15);else{v0.x*=.35;}float dr=.9/sqrt(L/10.),ek=exp(-dr*age),e=(1.-ek)/dr;vec3 vt=vec3(-uAir.x*.6,-9.81/dr*.5,uAir.y*.6),p=lip?p0:p0+vt*age+(v0-vt)*e;
 float q=age/life,r=L*size*(lip?ss(0.,.3,q)*(1.-.6*ss(.6,1.,q)):.55+.95*sqrt(q)),up=p.y/(L*.45);if(p.y<-.6*r)return;
 vR.y=(1.-ss(last-(last>6.?1.6:1.8),last,a))*(1.-(uC.w>0.?ss(.40,.80,j.open):ss(.25,.70,j.open)))*mix(1.,ss(6.*r,10.*r,length(p-uEye)),ss(4.5,6.,a))*mix(1.,ss(.10,.34,up),uC.w)*(jet?1.-(1.-uTorn)*ss(.38,.66,p.y/L):1.); // a thrown jet tears to drops as it climbs over the wave: one left whole up there is a stone in the sky. The old roll may run over the eye: its heads are gone before. What is left of it: it tears away from the rim instead of turning to glass, and stays as long as the roller under it (billows.js), or that would stand there bare
 // vR.x: light under a heavy lip that has come down here. While the tube stands, what lies between the face and the curtain has a roof: seen from the open end it is dark, like the water there.
 if(lip){p.y-=.15*r;vR.y=ss(.4,.8,j.te)*(1.-ss(.2,.7,j.te-v.z))*(1.-ss(.6,1.,q))*(1.-ss(.40,.80,j.open))*ss(3.*r,6.*r,length(p-uEye));}
 float pull=1.;if(uSl.x>0.){float ro=rowOf(j.tau,v.z);vec4 tp=atlas0(${LM.tip},ro,j.m),cr=atlas0(int(CREST),ro,j.m);float xa=j.xr+L*(blendXY(META,ro,j.m).x+cr.x),f=(p.x-xa)/max(L*(tp.x-cr.x),.05*L);vR.x=1.-(1.-ss(.65,.95,length(vec2(f,p.y/max(L*j.amp*cr.y,.1)))))*ss(.0,.2,f)*(1.-ss(.9,1.6,a));pull=mix(ss(.9,1.4,f),1.,ss(.9,1.6,a));} // pull: heads are drawn a little nearer to the eye than they are, so that the water they stand on does not cut them; one behind the curtain came through its roof that way, as a flat disc
 vec3 er=normalize(uEye-p);vS=foamSky(.5*(skyOf(normalize(vec3(er.x,.22,er.z)))+skyOf(normalize(vec3(uSun.x,.22,uSun.z)))));vZ=foamSky(skyOf(vec3(0,1,0)));vH=h.x*7.+g.y;vA=vec4((jet?.85:1.)*ss(0.,.04,q)*ss(0.,.15,vR.y)*(jet?1.-.75*ss(.50,.85,p.y/L):1.)*ss(.8*r,3.*r,length(p-uEye)),q,mix(uB2.x>0.?.12:.30,1.10,ss(-.05,1.05,up*.62+.22*k01+.75*(vn2(vec2(z*5./L,j.tau*.9+up*2.+n))-.28)+mix(.60,.25,uTorn)*(vn2(vec2(z*2.2/L+3.,p.y*2.6/L+j.tau*.35))-.5))),p.y/r);
 if(vA.x<.01)return; vec3 d=(uEye-p)/length(uEye-p);p+=d*r*pull*(lip?.6:mix(1.7,.7,ss(.5,1.1,j.tau-v.z))*ss(.0,.15,j.tau-v.z));vec3 vel=vt+(v0-vt)*ek;vec2 dv=vec2(dot(vel,uRight),dot(vel,uUp));float vl=length(dv),an=(h.w-.5)*2.4,st=jet?1.+mix(.7,1.15,uTorn)*ss(.05,.6,vl/sp):1.+.35*g.y;vec2 ax=jet?dv/max(vl,.01):vec2(cos(an),sin(an)),c=vec2(ax.x*aQ.x*st-ax.y*aQ.y/sqrt(st),ax.y*aQ.x*st+ax.x*aQ.y/sqrt(st));vB=vec4(ax,r/L,jet?st:0.); // thrown water draws out along its path
 p+=(uRight*c.x+uUp*c.y)*r;gl_Position=uVP*vec4(p,1);}`;
export const CROWD_FS = `#version 300 es
precision highp float;in vec2 vQ;in vec4 vA;in vec4 vB;in float vH;in vec3 vS;in vec3 vZ;in vec2 vR;out vec4 o;uniform vec4 uSl;uniform float uCore;uniform sampler2D uBil,uFoam;uniform vec3 uRight,uUp,uSun,uSunCol;uniform float uExp,uTorn; // uTorn 1: heads that melt into one torn white wall (breaks.js, crowd, third number)
${TONE}
void main(){float r2=dot(vQ,vQ);if(r2>1.)discard;float q=vA.y,jet=min(1.,vB.w),k=.07+.75*vB.z;vec2 u=vQ*vec2(1.,1.)*k;if(jet>0.)u*=vec2(.55,1.25);vec4 b=texture(uBil,u+vec2(vH,vH*1.7)),f=texture(uBil,u*2.7+vec2(vH*2.3,vH)),d=texture(uFoam,u*3.1+vec2(vH*1.3,-vH));
 float lump=b.b*.70+f.b*.30,grain=mix(f.a*.35+f.b*.30+b.a*.35,d.a*.45+d.g*.30+b.a*.25,smoothstep(3.,10.,3174.*length(dFdx(u)))),edge=(1.-r2)*mix(1.05,.80,uTorn)+(lump-.52)*mix(1.1,1.35,uTorn)+(grain-.5)*(mix(.45,mix(1.15,.75,jet),uTorn)+1.2*q),thr=.14+mix(.80*q*q*q,1.25*q,jet)+.95*(1.-vR.y); // it goes from the edge inwards and in holes: lumps, then rags, then drops. Close to the eye, where a pixel is less than a few of the foam picture's own, its round bubbles would stand there as rows of dots: there the billows alone tear it
 float soft=.14+.30*q+.14*uTorn,a=vA.x*smoothstep(thr-soft*.3,thr+soft,edge)*smoothstep(-.15,.25,vA.w+(vB.y*vQ.x*max(1.,vB.w)+vB.x*vQ.y)*.9);if(uCore>.5?a<.93:a<.01)discard; // the solid middle is drawn first and writes depth, so nothing hidden behind it is worked out or blended
 if(uCore>.5)a=1.;
 vec2 g=vQ*mix(1.,.30,uTorn)-((b.rg-.5)*mix(2.3,1.3,uTorn)+(f.rg-.5)*mix(.45,1.5,uTorn));g=vec2(vB.x*g.x-vB.y*g.y,vB.y*g.x+vB.x*g.y);vec3 F=normalize(cross(uRight,uUp)),N=normalize(uRight*g.x+uUp*g.y+F*(.25+.65*sqrt(1.-r2)));
 float sun=smoothstep(-.40,.95,dot(N,uSun)),crag=smoothstep(.20,.75,lump),ao=vA.z*mix(.50,1.08,crag)*mix(.60,1.,smoothstep(-.9,.35,N.y));ao=mix(ao,clamp(.16+.85*vA.z+.75*(grain-.45)+.38*(crag-.5),.12,1.2),uTorn); // torn: light by the place in the whole wall, not by the form of each head
 vec3 W=vec3(.3,.5,.2);float top=1.35*dot(mix(vS,vZ,.4),W)+.9*dot(uSunCol,W);vec3 sky=mix(vS,vZ,.35+.35*N.y),cool=mix(vS,vZ,.5);
 float even=uSl.x>0.?.10:0.;ao=mix(ao,.80,even);sun=mix(sun,.55,even*.8); // a heavy lip throws one thick wall: less light and dark from head to head
 vec3 c=vec3(.95,.97,.98)*min(1.,1.55/top)*(sky*1.30*(.62+.38*N.y)*mix(.35,1.,ao)+cool*.30*(1.-ao)+uSunCol*(.15+.85*sun)*mix(.20,1.,ao)); // light goes from bubble to bubble and comes out on the side in shade too; hollows get what is left of the sky's
 float sh=(1.-uTorn)*clamp(1.15-ao*.75-sun*.55,0.,1.);c*=mix(vec3(1),vec3(.69,.765,.84),sh)*mix(vec3(.16,.20,.21),vec3(1),vR.x); // the shaded side is blue-grey and clearly darker: it sees the sea and the wave's own shade, not the sun
 float back=smoothstep(.05,-.75,dot(F,uSun));if(back>0.)c+=uSunCol*back*back*(.25+.75*vA.z)*(1.-.7*sh)*(.55*(1.-smoothstep(.0,.55,edge-thr))+.10*crag); // the sun behind it: white water is thin at its edges and lets the light on towards the eye
 o=vec4(tone(c)*a,a);}`;
export function drawCrowd(e, spray, t, vp, view, cam) {
  const F = e.field, gl = e.gl, H = Math.round((F.def.crowd?.[1] ?? 1) * (e.q.spray > 1e4 ? HEADS.high : e.q.spray > 5000 ? HEADS.medium : HEADS.low)); if (!F.billows || F.def.crowd === 0) return 0; let n = 0; const P = e.programs.crowd, u = P.u;
  gl.useProgram(P.p); e.bind(P, [['uA0', e.tex.a0, 1], ['uBil', e.tex.billow], ['uFoam', e.tex.foam], ['uEnv', e.env.t]]); e.breakUniforms(u, t); gl.uniform3fv(u.uSun, e.L.sun); gl.uniform3fv(u.uSunCol, e.lit.sunCol); gl.uniform1f(u.uExp, e.exposure); gl.uniform1f(u.uTorn, F.def.crowd?.[2] ?? 0);
  gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uRight, view[0], view[4], view[8]); gl.uniform3f(u.uUp, view[1], view[5], view[9]); gl.uniform3fv(u.uEye, cam.eye); gl.uniform2f(u.uAir, F.air.off * 0.514, F.air.cross * 0.514); gl.bindVertexArray(e.quad);
  const list = []; for (const w of spray) { if (w.limit < 2) continue; const td = w.td, runs = e.sprayRuns(w, t, F.def.crowd?.[3] ? 0.25 : td, td + (F.def.billows.keep === 1 ? 10.7 : 7.2), CELLS), z0 = w.zp - 1.05 * w.reach, z1 = w.zp + 1.05 * w.reach; if (runs.length) list.push({ w, runs, z0, z1, ec: Math.max(0, Math.min(CELLS, Math.round((cam.eye[2] - z0) / (z1 - z0) * CELLS))), ox: cam.eye[0] > F.crestX(w, w.zp, t) ? 1 : -1 }); }
  // First the solid middles, from the eye outwards, with depth; then the soft rims from the far ends inwards. Cells on both sides of the eye: each side for itself.
  for (const core of [1, 0]) { gl.uniform1f(u.uCore, core); gl.depthMask(!!core); if (core) gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); gl.depthFunc(gl.LESS); } // LESS: the rim pass skips the middle of its own head
    for (const { w, runs, z0, z1, ec, ox } of core ? [...list].reverse() : list) { e.waveUniforms(u, w, t); const side = core ? -1 : 1;
      const go = (a, b, dir) => { if (b <= a) return; gl.uniform4f(u.uC, dir * side, ox * side, F.def.crowd?.[0] ?? 1, F.def.crowd?.[3] ?? 0); gl.uniform4f(u.uP, z0, z1, H, dir * side > 0 ? a : CELLS - b); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (b - a) * H); n += core * (b - a) * H; }, far = [...runs].reverse();
      for (const [c, m] of core ? far : runs) go(c, Math.min(c + m, ec), 1); for (const [c, m] of core ? runs : far) go(Math.max(c, ec), c + m, -1); } }
  gl.depthFunc(gl.LEQUAL);
  return n;
}
