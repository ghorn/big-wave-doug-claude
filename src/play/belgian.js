// The boards and the wing of Thomas: the flag on the nose and over the whole bottom, a waffle to stand on, fries spilled over the deck, and on each length of board a drawing of its own. All of it is drawn in the shader; nothing is loaded.
// v: place in a drawing, 1 at its rim, x to the right and y up; K: the size of a pixel there; c: what lies under it. ss, cap and IN are those of boards.js and wing.js.
const INK = '#17181c', GOLD = '#efab2e', CRUST = '#a3600f';
export const DRAWN = {
  // Extra Mayo. A brass-edged roundel, the Belgian colours on the
  // paper and the crest of a breaking wave doubling as the sauce.
  // Use the same signed distances on sail, wing and deck. Keep the
  // strokes legible on a distant rig without a separate decal pass.
  fries: `{
    vec2 uv=vec2(v.x+.104*v.y,v.y-.104*v.x)*.991;
    float rr=length(v);
    vec3 navy=#0a202b, bone=#fff3cf, sun=#ffbd24, fire=#e33125;
    c=mix(c,navy,IN(rr-1.055));
    c=mix(c,bone,IN(rr-1.014));
    c=mix(c,navy,IN(rr-.965));
    c=mix(c,mix(fire,sun,ss(-.85,.90,uv.y)),IN(abs(rr-.897)-.023));
    // A rising red sun, visible between the five cut tips.
    float rise=length(uv-vec2(0.,.135))-.655;
    c=mix(c,mix(#be1d20,#ff5432,ss(.18,.72,uv.y)),IN(max(rise,-uv.y)));
    for(int j=0;j<5;j++){
      float n=float(j)-2.;
      vec2 u=uv-vec2(.117*n,-.08);
      float sl=.27*n, co=inversesqrt(1.+sl*sl);
      u=vec2(u.x-sl*u.y,u.y+sl*u.x)*co;
      float top=j==2?.90:abs(n)>1.5?.66:j==1?.77:.725;
      float fry=max(abs(u.x)-.085,max(-u.y,u.y-top+.24*u.x));
      c=mix(c,navy,IN(fry-.034));
      c=mix(c,mix(#eb7122,sun,ss(-.018,.019,.045-u.x)),IN(fry));
      c=mix(c,#fff091,IN(max(fry+.006,min(u.x+.048,top-u.y-.045-u.x*.3))));
    }
    // A folded paper cornet. The dark stripe meets the shirt in shadow.
    float X=uv.x+.052,Y=uv.y+.86;
    float cone=max((abs(X)-.69*Y)*.824,max(-Y,Y-.91-.125*X));
    c=mix(c,navy,IN(cone-.06));
    c=mix(c,bone,IN(cone-.016));
    vec3 flag=mix(#121827,sun,ss(-K,K,X+.16*Y));
    flag=mix(flag,fire,ss(-K,K,X-.19*Y));
    c=mix(c,flag,IN(cone+.057));
    c=mix(c,#a81622,IN(max(cone+.065,.38*Y-X)));
    // Curl, foam and receding streak, in three cut shapes.
    vec2 p=uv-vec2(.24,-.14);
    float hollow=length(p-vec2(.095,-.060))-.217;
    float lip=length(p)-.36;
    float swell=cap(uv,vec2(-.66,.19),vec2(.032,-.088),.028,.158);
    float wave=min(max(lip,-hollow),swell);
    wave=max(wave,-uv.y-.333+.12*uv.x);
    c=mix(c,navy,IN(wave-.049));
    c=mix(c,#098e9a,IN(wave));
    c=mix(c,bone,IN(max(wave,min(.018-uv.y-.13*uv.x,lip+.078))));
    c=mix(c,#55dae1,IN(max(wave,abs(lip+.104)-.017)));
    c=mix(c,navy,IN(hollow+.006));
    c=mix(c,#23abb6,IN(max(wave,abs(lip+.119)-.028)));
    float plume=cap(uv,vec2(-.593,.32),vec2(-.155,.18),.022,.079);
    float tip=cap(uv,vec2(.532,.032),vec2(.55,-.073),.048,.035);
    c=mix(c,bone,IN(min(plume,tip)));
    c=mix(c,bone,IN(min(length(uv-vec2(-.693,.394))-.036,length(uv-vec2(.503,-.187))-.039)));
    vec2 spark=abs(uv-vec2(.615,.523));
    c=mix(c,bone,IN(min(spark.x+.36*spark.y,spark.y+.44*spark.x)-.048));
  }`,
  // a black pot of mussels, steaming
  pot: `for(int j=0;j<3;j++){float x_=v.x-(float(j)-1.)*.34-.07*sin(v.y*9.+float(j)*2.);c=mix(c,#a9b4b8,.7*IN(max(abs(x_)-.026,abs(v.y-.80)-.17)));}
  for(int j=0;j<9;j++){float f=float(j),a=.9*sin(f*2.4),C=cos(a),S=sin(a);vec2 p=v-vec2((mod(f,5.)-2.)*.27+(f>4.5?.13:0.),f>4.5?.36:.17+.05*sin(f*3.));p=vec2(C*p.x+S*p.y,C*p.y-S*p.x);float d=(length(p/vec2(1.55,.80+.25*p.x))-.135)*.8;c=mix(c,#0c0f1c,IN(d-.022));c=mix(c,mod(f,2.)>.5?#26335c:#3b4a78,IN(d));if(mod(f,3.)<.5)c=mix(c,#f0862a,IN(d+.055));c=mix(c,#8ea0c8,.8*IN(max(abs(p.y-.045)-.012,abs(p.x)-.09)));}
  {vec2 q=abs(v-vec2(0.,-.40))-vec2(.60-.05*(v.y<-.4?1.:0.),.34);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.10,h=abs(length(vec2(abs(v.x)-.80,v.y+.22))-.13)-.042;c=mix(c,${INK},IN(h));c=mix(c,#0a0b0d,IN(d-.02));c=mix(c,#24272d,IN(d));c=mix(c,#6a7078,IN(max(abs(v.y-.0)-.030,abs(v.x)-.68)));c=mix(c,#8d949c,IN(max(abs(v.x+.50)-.030,abs(v.y+.38)-.20)));c=mix(c,#f2efe6,IN(max(abs(length(vec2(v.x,v.y+.40))-.17)-.02,-1.)));}`,
  // the sausage roll he is called after
  roll: `{vec2 q=vec2(.819*v.x+.574*v.y,.819*v.y-.574*v.x);float s=cap(q,vec2(-.92,0.),vec2(.92,0.),.135,.135),d=cap(q,vec2(-.62,0.),vec2(.62,0.),.31,.31)+.012*sin(q.x*13.);c=mix(c,#5c2414,IN(s-.03));c=mix(c,#b5573a,IN(s));c=mix(c,#e59a78,IN(max(s+.03,abs(q.y-.05)-.02)));c=mix(c,#7a430f,IN(d-.035));c=mix(c,mix(#c67a1c,#f4c25a,ss(-.26,.22,q.y)),IN(d));for(int j=0;j<5;j++){float x_=q.x-(float(j)-2.)*.27-.35*q.y;c=mix(c,#8a4c12,IN(max(d+.05,abs(x_+.0)-.028)));c=mix(c,#ffe3a0,IN(max(d+.05,abs(x_+.055)-.022)));}}`,
  // nine balls and the pipes between them
  atom: `{vec2 P[9]=vec2[9](vec2(0.,.84),vec2(-.62,.40),vec2(.62,.40),vec2(.15,.20),vec2(-.15,-.20),vec2(-.62,-.40),vec2(.62,-.40),vec2(0.,-.84),vec2(0.,0.));int A[16]=int[16](0,0,0,7,7,7,1,2,1,2,3,3,8,8,8,8),B[16]=int[16](1,2,3,4,5,6,5,6,4,4,5,6,0,7,1,6);
  for(int j=0;j<16;j++){float d=cap(v,P[A[j]],P[B[j]],.036,.036);c=mix(c,#3c444e,IN(d-.018));c=mix(c,#a7b2bd,IN(d));}for(int i=0;i<9;i++){int j=i==0?4:i==4?8:i==8?3:i;vec2 q=v-P[i==3?0:j];float R=j==8?.185:.17,d=length(q)-R;c=mix(c,#2c333c,IN(d-.022));vec3 m=mix(#66727f,#e4ebf0,ss(-.16,.14,q.y-.4*q.x));m=mix(m,#8fa6b8,ss(.03,.0,abs(q.y+.02+q.x*q.x*1.5)));c=mix(c,m,IN(d));c=mix(c,#ffffff,IN(length(q-vec2(-.055,.07))-.030));}}`,
  // a bicycle on cobbles
  bike: `{vec2 r=(v-vec2(0.,-.98))/vec2(.235,.17);r.x+=.5*mod(floor(r.y),2.);vec2 g=abs(fract(r)-.5);float in_=IN(max(abs(v.x)-1.12,max(v.y+.60,-1.10-v.y))),h=fract(sin(dot(floor(r),vec2(12.9,78.2)))*43758.5);c=mix(c,#4a4540,in_);c=mix(c,mix(#8d8478,#b9ae9c,h),in_*ss(.47,.40,length(max(g-vec2(.24),0.))+.24));}
  for(int j=0;j<2;j++){vec2 q=v-vec2(j==0?-.58:.58,-.22);float R=length(q);c=mix(c,${INK},IN(abs(R-.38)-.034));float sp=abs(fract(atan(q.y,q.x)*2.2282)-.5)*.449*R;c=mix(c,#8a8f94,.8*IN(max(.449*.5*R-sp-.007,R-.35)));c=mix(c,${INK},IN(R-.05));}
  {vec2 a=vec2(-.58,-.22),b=vec2(-.06,-.24),s_=vec2(-.24,.34),h=vec2(.42,.36),f=vec2(.58,-.22);float d=min(min(cap(v,a,b,.030,.030),cap(v,b,s_,.036,.036)),min(min(cap(v,s_,a,.024,.024),cap(v,s_,h,.036,.036)),min(cap(v,b,h,.036,.036),cap(v,h,f,.032,.026))));c=mix(c,#c4101f,IN(d));float k=min(min(cap(v,s_,vec2(-.27,.47),.026,.026),cap(v,vec2(-.40,.49),vec2(-.13,.49),.045,.030)),min(cap(v,h,vec2(.39,.52),.026,.026),min(cap(v,vec2(.39,.52),vec2(.60,.54),.026,.026),abs(length(v-vec2(.60,.45))-.09)-.024+step(v.x,.60)*9.)));c=mix(c,${INK},IN(k));c=mix(c,${INK},IN(abs(length(v-b)-.085)-.024));c=mix(c,${INK},IN(cap(v,b,b+vec2(.10,-.17),.02,.02)));}`,
  // a sun and two people, by somebody small
  kids: `{vec2 u=v+.016*sin(v.yx*21.)+.010*sin(v.yx*47.+1.);vec2 q=u-vec2(-.62,.66);float R=length(q),an=atan(q.y,q.x),ray=max(abs(fract(an*1.4324)-.5)*.698*R*2.-.05,abs(R-.42)-.10);c=mix(c,#f09a12,IN(abs(R-.23)-.030));c=mix(c,#ffcf2e,.85*IN(R-.20)*(.65+.35*step(.3,fract((q.x+q.y)*16.))));c=mix(c,#f09a12,IN(max(.698*R*.5-abs(fract(an*1.4324)-.5)*.698*R-.022,abs(R-.41)-.09)));
  for(int j=0;j<2;j++){float g=j==0?1.:.76;vec2 p=(u-vec2(j==0?-.02:.62,-.78))/g;vec3 k_=j==0?#c4101f:#2a5fb0;float d=abs(length(p-vec2(0.,1.13))-.17)-.028,dress=max(abs(p.x)-.10-.34*(.92-p.y)*.62,max(p.y-.92,.38-p.y));d=min(d,min(cap(p,vec2(-.09,.38),vec2(-.11,.0),.028,.028),cap(p,vec2(.09,.38),vec2(.12,.0),.028,.028)));d=min(d,min(cap(p,vec2(-.06,.80),vec2(-.36,.62+.2*float(j)),.028,.028),cap(p,vec2(.06,.80),vec2(.37,j==0?.52:.95),.028,.028)));d=min(d,min(length(p-vec2(-.055,1.17))-.022,length(p-vec2(.055,1.17))-.022));d=min(d,max(abs(length(p-vec2(0.,1.12))-.085)-.015,p.y-1.09));c=mix(c,k_,IN(abs(dress)-.022));c=mix(c,k_,.75*IN(dress)*step(.35,fract((p.x*.8+p.y)*11.)));c=mix(c,${INK},IN(d));c=mix(c,j==0?#7a4a1e:#c98a2a,IN(max(abs(length(p-vec2(0.,1.15))-.19)-.035,1.20-p.y)));}
  c=mix(c,#2a78b8,IN(max(abs(u.y+.90+.045*sin(u.x*12.))-.030,abs(u.x)-.95)));}`,
};
const ON = { grovel: 'pot', hybrid: 'kids', pin: 'roll', mini: 'bike', gun8: 'atom', gun86: 'roll', gun96: 'pot', gun106: 'atom', tow510: 'fries', short: 'fries', fish: 'pot', stepup: 'roll', funboard: 'atom', semigun: 'bike', gun9: 'fries', gun: 'bike', longboard: 'kids', tow: 'roll', tow7: 'atom', wake: 'pot', foil: 'kids', boogie: 'fries' };
// Waffle, from a to b along the board and h to either side: ridges of batter round deep squares, baked darker at the edge
const WAFFLE = (a, b, h) => `{float A=${a},B=${b},Q=${h},in_=inside(A,B,x)*ss(Q+aa,Q-aa,z)*deck;vec2 g=abs(fract(vec2(x+vR.z,x-vR.z)/.047)-.5);float m_=max(g.x,g.y),rim=ss(.030,.0,min(min(x-A,B-x),Q-z)),far_=ss(.004,.020,aa);vec3 k_=mix(#b06d22,#e2a64c,mix(ss(.30,.42,m_),.55,far_));k_=mix(k_,#8a4e14,.55*rim+.25*(noise(vR.xz*60.)-.5)+.45*ss(.36,.30,m_)*ss(.20,.30,m_)*(1.-far_));c=mix(c,k_,in_);pad=max(pad,.8*in_);}`;
// H, half: half its length and width as shader text, feet: where the straps are, front and back, or none
export function belgian(kind, H, half, feet) {
  const all = feet || kind === 'foil', small = kind === 'foil' || kind === 'boogie';
  return `float H=${H},s_=deck>.5?1.:-1.,W_=vR.z*s_/max(w,.01),k_=fwidth(W_)+1e-4,q=x+1.1*z*z,nose=H*${kind === 'foil' ? '.50' : feet ? '.80' : '.60'};vec3 flag=mix(#111216,#f2b70a,ss(-.3333-k_,-.3333+k_,W_));flag=mix(flag,#c4101f,ss(.3333-k_,.3333+k_,W_));c=flag;
  if(deck>.5){vec3 cream=#efe6d0;float in_=step(q,nose)*step(-.86*H,x)*ss(.020-aa,.020+aa,w-z);vec3 d=cream;
   ${small ? '' : `float R_=min(.17,${feet ? '.54' : '.84'}*${half}),X_=${feet ? `${(feet[0] + 0.125).toFixed(3)}+R_` : `H*${kind === 'short' || kind === 'fish' ? '.24' : '.30'}`};`}vec2 g=vRXZ/.125,i_=floor(g);for(int j=0;j<4;j++){vec2 o_=i_+vec2(j%2,j/2)-step(fract(g),vec2(.5)),h=vec2(fract(sin(dot(o_,vec2(127.1,311.7)))*43758.5),fract(sin(dot(o_,vec2(269.5,183.3)))*43758.5));float a=h.x*6.28;vec2 p=(g-o_-.5-.28*(h-.5)),e_=vec2(cos(a),sin(a))*(.20+.10*h.y);float D=cap(p,-e_,e_,.050,.044)+${small ? '0.' : `9.*step(max(abs(o_.y+.5)*.125,abs((o_.x+.5)*.125-X_)),R_*1.12+.045)`},K=aa/.125;d=mix(d,${CRUST},IN(D-.018));d=mix(d,${GOLD},IN(D));}
   ${small ? '' : `{vec2 v=vec2(vR.z,x-X_)/R_;float K=aa/R_;vec3 c_=c;c=d;if(max(abs(v.x),abs(v.y))<1.3){${DRAWN[ON[kind] || 'fries']}}d=c;c=c_;}`}
   c=mix(c,d,in_);c=mix(c,#111216,inside(nose,nose+.012,q)*ss(.0,.004,w-z));c=mix(c,#111216,ss(.012,.012-aa,w-z)*step(q,nose));}
  ${feet ? WAFFLE(`${(feet[1] - 0.17).toFixed(3)}`, `${(feet[0] + 0.105).toFixed(3)}`, 'w-.026') : kind === 'foil' ? WAFFLE('-.60*uForm.z', '.375*uForm.z', 'w-.032') : kind === 'boogie' ? '' : WAFFLE('-H+.09', `-H+${kind === 'longboard' || kind.startsWith('gun') ? '.62' : '.40'}`, 'min(w-.026,.170)')}${all ? '' : 'wax=.40*deck*ss(H*.55,H*.40,x)*ss(-H+.40,-H+.55,x)*ss(.02,.05,w-z);'}`.replaceAll('vRXZ', 'vR.xz');
}
