import { measuredAxes } from './axes.js';
import { LIFT } from '../input/touch.js';
import { handView } from './reach.js';
import { riderRadius } from '../ride/circle.js';
// The controls at work, in the scene itself: what is asked in blue and what comes of it in amber, as in the plots (scopeview.js says so on the picture). It only reads: the log of signals (scope.js), the pose that is shown, and the height of the water.
//   showScope(debug, S, t, pose, height, set) => [{ p: [x, y, z], text, ink, to }]     once a picture, before engine.render; what comes back are the names of the marks and where they stand, m (way: the points of a long line, its name stands at the last one that is in the picture; from: the other end, the name goes on beyond the mark), for drawNames() of scopeview.js. set: which plots are shown. With Ride he sees the marks of the law he rides and no others; with Feet how he does it, the same for every law. hidden(x, y, z): the path ends there, a pad lies over it. debug: engine.debug; height(x, z): the water, m. null when there is nothing to show
//   hideScope(debug)
import { VEER } from '../ride/prone.js';
import { smooth as edgeRamp } from '../ride/math.js';
import { balanceAt, fallView } from './bailview.js';
import { BALANCE_LIMIT } from '../ride/balanceloss.js';
import { COURSE, DRIFT, courseAt, courseView, enabled, responseView } from './watercourse.js';
import { HZ, EACH } from './scope.js';
import { INK } from './scopeview.js'; import { LAWS, LINE, PULL, shape } from '../ride/laws.js'; import { viewOf } from './lawview.js'; import { lay, swing, aimOf } from '../ride/frame.js'; import { ACTS, up as up_, weights, few, shown, MOST_EDGE } from './acts.js'; const NOTHING = new Set(), NAME = 'scope', LONG = 1.7 /* m that stand for 1 g: longer, it reaches the buttons */, BODY = 1.75, POLE = 2.5 /* m: the poles are thin before him and thick above his head */, SOON = 2, DOTS = 24, hex = (c, a = 1) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).concat(a), ASK = hex(INK.ask), GOES = hex(INK.goes), GOT = hex(INK.got), WATER = hex(INK.ref), LESS = hex(INK.less), MORE = hex(INK.more), PALE = [0.96, 0.93, 0.86, 0.85], soft = c => [c[0], c[1], c[2], c[3] * 0.5];
// The pale datum, delivered angle and command have independent keys.
// When both comparisons are visible their colours occupy disjoint radii.
function railBands(B, bands, hidden, law, foot,
    at, radius, got, ask) {
  if(hidden.has(law+'.got') || !Number.isFinite(got))return;
  const flat=!hidden.has(law+'.frame');
  const request=Number.isFinite(ask) && !hidden.has(law+'.ask');
  const achieved=at(got,radius);
  if(flat)angleBetween(B,bands,foot,at(0,radius),achieved,PALE,GOT,
    request ? .50*radius : 0,request ? .63*radius : .90*radius);
  if(request)angleBetween(B,bands,foot,achieved,at(ask,radius),GOT,ASK,
    flat ? .77*radius : 0,.90*radius);
}

const turn = (q, v) => { const [x, y, z, w] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
// Actual directions in 3D, without projecting to the screen or opening
// a small angle for legibility. The sector takes the shorter way around.
// A shared origin has no unique colour. Use the mean on its single point.
// With the fill off, trace the same angle on a single fine arc.
function angleBetween(B,bands,origin,start,end,
    from,to,inner,outer,radius=inner?(inner+outer)/2:.9*outer) {
  angleBand(bands||B,origin,start,end,from,to,inner,outer,bands?undefined:radius);
}
export function angleBand(batch, origin, start, end,
    from, to, inner, outer, arc) {
  const unit=p => {
    const d=p.map((v,i)=>v-origin[i]);
    const r=Math.hypot(...d);
    return r>1e-8 ? d.map(x=>x/r) : null;
  };
  const a=unit(start), b=unit(end);
  if (!a || !b || !(outer>inner && inner>=0)) return;
  const dot=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const normal=b.map((x,i)=>x-dot*a[i]);
  const sin=Math.hypot(...normal);
  if (!(sin>1e-7)) return; // coincident or ambiguous half turn
  const theta=Math.atan2(sin,dot);
  const count=Math.max(2,Math.ceil(theta/(Math.PI/60)));
  if(arc!==undefined)outer=arc;
  const colour=t=>[...from.slice(0,3).map((x,j)=>(1-t)*x+t*to[j]),arc===undefined ? .3 : 1];
  const centre=colour(.5);
  let c=colour(0), p=origin.map((x,j)=>x+outer*a[j]), q=origin.map((x,j)=>x+inner*a[j]);
  for(let i=1;i<=count;i++){
    const t=i/count, u=Math.cos(t*theta), v=Math.sin(t*theta)/sin;
    const d=a.map((x,j)=>x*u+normal[j]*v);
    const r=origin.map((x,j)=>x+outer*d[j]), s=origin.map((x,j)=>x+inner*d[j]), k=colour(t);
    if(arc!==undefined) {
      batch.line(...p,...r,c,.018,k);
      p=r;c=k;continue;
    }
    batch.fillVertex(q,inner?c:centre);
    batch.fillVertex(p,c);
    batch.fillVertex(r,k);
    if(inner){
      batch.fillVertex(q,c);
      batch.fillVertex(r,k);
      batch.fillVertex(s,k);
    }
    c=k;p=r;q=s;
  }
}
// The marks of the laws, by the names in lawview.js. Each says the numbers of the law as the log has them: v('law.ask'), v('law.got'), and where it has one v('law.ref') and its limits
const named = d => up_(2, 4, Math.abs(d)) /* the water beside what he feels is drawn from 1 deg on and named from about 3: or it would talk all the time */, FELT = 1.7 /* m: how far out it is drawn */, NEAR_PLACE = 4 /* m: no further off than this is it drawn */, WIDER = 3, PUSH = 1.5 /* m for 1 g, whatever pushes */, fade = (c, a) => [c[0], c[1], c[2], (c[3] ?? 1) * a], num = (a, unit, d = 0) => { const s = Math.abs(a).toFixed(d); return `${a < 0 && +s ? '\u2212' : ''}${s}${unit}`; }, end = (v, side) => v(side > 0 ? 'law.hi' : 'law.lo'), toward = (x, s, thumb, small) => thumb && Math.abs(x) > small ? Math.sign(x) : s /* where a name stands: not by the bare sign of a number that shakes about nothing */;
const ROSE = 2.4 /* m */, RAIL = 1.2 /* m: the edge in Line */, BEND = 3 /* m, as it is drawn */;
// A small rail curvature can still demand a large edge at speed.
// Give all stages the same units at the same magnitude, even on release.
function bendText(c) {
  if (!Number.isFinite(c)) return '—';
  if (c===0) return 'straight';
  const a = Math.abs(c);
  if (a>=.25) return (c<0?'L ':'R ')+Math.round(57.29578/a)+' m';
  if (a<.005) return (c<0?'L':'R')+' <0.01°/m';
  return (c<0?'−':'+')+a.toFixed(2)+'°/m';
}
export const MARKS = {
  // Bite. A protractor at the raised rail: from the water, on which the board would lie flat, up to the most; a full thumb is all of it
  fan({ B, v, names, tip: up, thumb, s, law, hidden, bands }) {
    const most = end(v, s), R = 2, ray = (e, r = R) => up(e - 90 * s, r) /* about t, from the water: as far as the push of the water stands off n */, draw = (e, c, wide, r = R) => B.line(...up(0, 0), ...ray(e, r), c, wide), n = Math.max(3, Math.round(Math.abs(most) / 3));
    draw(0, PALE, 0.025); draw(most, PALE, 0.025); for (let i = 0; i < n; i++) B.line(...ray(most * i / n), ...ray(most * (i + 1) / n), PALE, 0.018, PALE);
    const got=v('law.got'),ask=v('law.ask');
    draw(got,GOT,.032);
    if(thumb)draw(ask,ASK,.032);
    railBands(B,bands,hidden,law.id,up(0,0),ray,R,got,thumb?ask:NaN);
    names.push({ from: up(0, 0), p: ray(0), text: 'flat', ink: '', to: -s }, { from: up(0, 0), p: ray(most), text: `most ${num(most, '\u00b0')}`, ink: '', to: -s }, { from: up(0, 0), p: ray(got), text: `got ${num(got, '\u00b0')}`, ink: 'got', to: -s }); if (thumb) names.push({ from: up(0, 0), p: ray(v('law.ask')), text: `asked ${num(v('law.ask'), '\u00b0')}`, ink: 'ask', to: -s }); for (const q of names) if (q.from) q.rail = s > 0 ? 'r' : 'l'; /* over the other rail it is another fan: its names come up there, they do not fly across */
  },
  // Force. Resolve the displayed 20 ms vector on n and b. Using the
  // rider’s 100 ms command load here mixes two different force samples.
  push({ B, v, names, foot, spot3, thumb, s, hidden }) {
    const spot = (g, a, h = 0.06) => spot3(a, g * PUSH, h), shaft = (g, a, c) => { if (Math.abs(g) < 0.02) return B.dot(...spot(0, a), c, 0.12); const o = spot(0, a), e = spot(g, a); B.line(...o, ...e, c, 0.05); B.arrow(...o, ...e.map((u, i) => u - o[i]), c); }, bar = (g, c) => B.line(...spot(g, -0.5), ...spot(g, 0.9), c, 0.04), got = v('law.got'), ask = v('law.ask'), most = end(v, s), to = g => toward(g, s, thumb, 0.1);
    bar(0, [...PALE.slice(0, 3), 0.4]);
    {
      const L = v('fr.Px')*v('fr.nx') + v('fr.Py')*v('fr.ny') + v('fr.Pz')*v('fr.nz');
      const e = spot3(0, 0, PUSH * L);
      if (Math.abs(L) > 0.05) { B.line(...foot, ...e, PALE, 0.04); B.arrow(...foot, ...e.map((u, i) => u - foot[i]), PALE); names.push({ from: foot, p: e, text: (hidden && enabled(hidden,'release.aim')?'20 ms ':'')+`load ${L.toFixed(1)} g`, ink: '', tint: v('act.light'), to: -s }); for (let i = 0; i < 6; i++) B.line(...spot3(0, got * PUSH * (i + 0.2) / 6, PUSH * L), ...spot3(0, got * PUSH * (i + 0.8) / 6, PUSH * L), fade(GOT, 0.6), 0.02); } } if (most === most) { bar(most, LESS); names.push({ from: foot, p: spot(most, -0.5), text: 'holds', ink: '', to: s }); } shaft(got, 0, GOT); names.push({ from: foot, p: spot(got, 0), text: `got ${num(got, ' g', 2)}`, ink: 'got', to: to(got) }); if (thumb) { shaft(ask, 0.5, ASK); names.push({ from: foot, p: spot(ask, 0.5), text: `asked ${num(ask, ' g', 2)}`, ink: 'ask', to: to(ask) }); }
  },
  // Line compares two signed headings on the face. A target to the
  // left of straight down can still ask for a right turn, and vice versa.
  rays({ B, v, names, foot, tip, thumb, s, turnTo, hidden, law, bands }) {
    const origin = turnTo(0, 0);
    const ray = (deg, length, colour, text,
        ink, dash = false) => {
      if (!Number.isFinite(deg)) return;
      const n = Math.ceil(length / .2);
      const way = Array.from({ length:n+1 }, (_,i) => turnTo(deg, length*i/n));
      if (dash) {
        for (let i=n;i>0;i-=2) B.line(...way[i-1], ...way[i], colour, .021);
      } else B.line(...origin, ...way[n], colour, .031);
      names.push({ from:origin, p:way[n], way, text, ink, to:toward(deg,s,true,5) });
    };
    for (let a=-90;a<90;a+=5)
      B.line(...turnTo(a,ROSE), ...turnTo(a+5,ROSE), fade(PALE,.5), .015);
    for (const a of [-90,-60,-30,30,60,90])
      B.line(...turnTo(a,ROSE-.10), ...turnTo(a,ROSE+.10), fade(PALE,.6), .018);
    const got=v('law.got'), ask=v('law.ask'), soon=v('law.soon'), carries=v('law.ref');
    ray(0, ROSE+.2, PALE, 'zero', '', true);
    ray(carries, ROSE+.2, PALE, 'wave carries '+num(carries,'°'), '', true);
    ray(got, ROSE+.3, GOT, 'nose '+num(got,'°'), 'got');
    if (thumb) {
      ray(v('law.free'), ROSE, WATER, 'drift', 'ref', true);
      ray(ask, ROSE+.4, ASK, 'asked '+num(ask,'°'), 'ask');
      ray(soon, ROSE-.2, MORE, LINE.sees+' s '+num(soon,'°'), 'more', true);
      // Separate the projected change from the remaining angle. Use
      // the law's signed difference even when it spans a half turn.
      const sweep = (a,b,left,right,r) => {
        if (!Number.isFinite(a) || !Number.isFinite(b)) return;
        const n=Math.ceil(Math.abs(b-a)/120);
        const point=i=>turnTo(a+(b-a)*i/n,ROSE);
        const ink=i=>left.map((v,j)=>v+(right[j]-v)*i/n);
        for(let i=0;i<n;i++) angleBetween(B,bands,origin,point(i),point(i+1),
          ink(i),ink(i+1),r*ROSE,(r+.085)*ROSE);
      };
      if (!hidden.has('line.more')) {
        if (!hidden.has('line.got')) sweep(got,soon,GOT,MORE,.60);
        if (!hidden.has('line.ask')) sweep(soon,ask,MORE,ASK,.78);
      }
    }
    { const e = v('edge.got'), w = v('edge.ask'), at = (d, r = RAIL) => tip(d - 90 * s, r); if (e === e) { /* the edge that his law has made of it, small, at the rail: another angle than the course, so it has a place of its own, and it stays without a thumb, for he carries edge then too */ B.line(...foot, ...at(0), PALE, 0.02); railBands(B,bands,hidden,law.id,foot,at,RAIL,e,thumb?w:NaN); B.line(...foot, ...at(e), GOT, 0.045); if (thumb && w === w) B.line(...foot, ...at(w), ASK, 0.04); names.push({ from: foot, p: at(e), text: thumb && w === w ? `edge ${num(e, '\u00b0')} of ${num(w, '\u00b0')}` : `edge ${num(e, '\u00b0')}`, ink: 'got', to: -s, rail: s > 0 ? 'r' : 'l' }); } }
  },
  // Three readings on one ruler, all across the followed face. This is
  // a scale diagram. The leg spring reference is not a measured height.
  reach({ B, v, names, reachSpot:spot, thumb, s }) {
    const h=v('law.high')/100, most=end(v,s);
    const ref=spot(0,h+.46);
    B.line(...spot(0,0),...spot(0,h),PALE,.023);
    B.line(...spot(-2,h),...spot(2,h),PALE,.023);
    B.line(...spot(0,h),...ref,fade(PALE,.46),.019);
    names.push({from:spot(0,h),p:ref,text:'Leg ref '+num(100*h,' cm'),ink:'',to:-s,
      track:'press.refLength',guide:true,readout:true});
    if (Number.isFinite(most)) {
      const p=spot(most,h+.35);
      B.line(...spot(most,h-.35),...p,LESS,.032);
      names.push({from:spot(0,h),p,text:'holds',ink:'',to:s});
    }
    const ruler=(cm,y,label,c,ink)=>{
      if (!Number.isFinite(cm)) return;
      const a=spot(0,y),p=spot(cm,y);
      if (cm!==0) B.line(...a,...p,c,.027);
      B.dot(...p,c,.058);
      names.push({from:a,p,text:label+' '+num(cm,' cm',1),ink,to:toward(cm,s,thumb,8),
        track:'press.'+ink,guide:true,readout:true});
    };
    if (thumb) ruler(v('law.ask'),h+.30,'Asked',ASK,'ask');
    ruler(v('law.got'),h,'Water equiv.',GOT,'got');
    const vec=id=>['x','y','z'].map(k=>v(id+k));
    const sx=vec('fr.t'),n=vec('fr.n'),q=vec('motion.q'),c=vec('motion.c');
    const across=c.reduce((sum,x,j)=>{
      const a=(j+1)%3,b=(j+2)%3;
      return sum+(x-q[j])*(sx[a]*n[b]-sx[b]*n[a]);
    },0);
    ruler(100*across,h-.30,'Body',MORE,'more');
  },
  // Lean. Poles from his feet, told from the one that stands square to the face. They lean about the line on the water, his way against the wave: what of it lies across the board is edge, the rest is weight on nose or tail
  poles({ B, v, names, foot, lean: up, onWay, thumb, last, bands, hidden, law }) {
    const zero = 0, L = POLE + 0.1, pole = (e, c, wide, as, text, ink, more) => { B.line(...up(zero + e, 0), ...up(zero + e, BODY), soft(c), wide * 0.6); B.line(...up(zero + e, BODY), ...up(zero + e, L), c, wide); names.push({ p: up(zero + e, L), as: up(zero + as, L), text, ink, ...more }); }, arc = (e, r, c) => { const n = Math.max(2, Math.round(Math.abs(e) / 3)); for (let i = 0; i < n; i++) B.line(...up(zero + e * i / n, r), ...up(zero + e * (i + 1) / n, r), c, 0.018, c); }, got = v('law.got'), ask = v('law.ask'), [asG, asA] = last('law.got', 'law.ask');
    railBands(B,bands,hidden,law.id,foot,up,BODY,got,thumb?ask:NaN);
    pole(0, PALE, 0.03, 0, 'square to the wave', '', { tint: v('act.slow') }); { const w = onWay(2.2); B.line(...onWay(-0.8), ...w, WATER, 0.04); names.push({ from: foot, p: w, text: 'his way on the wave', ink: 'ref', to: 1 }); } pole(got, GOT, 0.06, asG, `got ${num(got, '\u00b0')}`, 'got'); arc(got, BODY + 0.3, GOT); if (thumb) { pole(ask, ASK, 0.055, asA, `asked ${num(ask, '\u00b0')}`, 'ask'); arc(ask, BODY + 0.5, ASK); }
  },
  // Curve. The bend of his way: asked of the rail, and what the rail gives. What the slope adds the law leaves alone, so it is not here. As much of it as the circle of a full thumb is wide from its middle, drawn BEND m long: so a full thumb bends it by 57 degrees at every break, on 15 m and on 41. In the face of the wave (t and b), around the face as the law sees it: as they are, on the water, they ran far ahead and nearly in one line for the eye. A steady turn is a circle, and its radius is written on it
  circle({ v, B, names, bend, thumb, s, spot3, hidden }) {
    if (v('circle.trial') === 1) {
      // Same scale and t-b plane as asked and got. The two speed bars run
      // along t with 0.1 m drawn per m/s. A held circle has no live sample.
      const speed = v('circle.speed'), mean = v('circle.mean'), R = v('law.circle');
      const bar = (u, side, ink) => {
        const end = spot3(0.1*u, side, 0.28);
        B.line(...spot3(0, side, 0.28), ...end, ink, 0.035);
        B.dot(...end, ink, 0.05);
      };
      if (Number.isFinite(speed)) {
        bar(speed, -0.18, WATER);
        bend(s*57.29578/riderRadius(speed), WATER, 0.022, true, 0.32);
      }
      if (Number.isFinite(mean)) bar(mean, 0.18, PALE);
      const way = bend(s*57.29578/R, PALE, 0.025, false, 0.23);
      const state = Number.isFinite(speed) ? 'full' : Number.isFinite(mean) ? 'held' : 'board speed';
      const ref = hidden && enabled(hidden,'release.aim') && Number.isFinite(mean)
        ? ' · rider 0.30 s '+mean.toFixed(1)+' m/s' : '';
      names.push({from:way[0], p:way.at(-1), way, text:`${state} ${R.toFixed(1)} m`+ref, ink:'', to:s});
    }
    const line = (c, ink, wide, text, name, dash) => { if (!Number.isFinite(c)) return; const way = bend(c, ink, wide, dash, name === 'got' ? 0.04 : 0); names.push({ from: way[0], p: way.at(-1), way, text: `${text} ${bendText(c)}`, ink: name, to: toward(c, s, thumb, 0.5) }); }, most = end(v, s);
    if (most === most) line(most, LESS, 0.03, 'holds', '', true); if (thumb) line(v('law.ask'), ASK, 0.1, 'asked', 'ask'); line(v('law.got'), GOT, 0.045, 'got', 'got'); /* on it and narrower: where both are the same, both are seen */
  }
};
// What acts between the wish and what comes of it (acts.js), each at the place where it acts and as strong as it acts, a: 0 to 1. Each gives the point at which its name stands, or null. on(e): the point at e of the law's own unit, on its own axis; base: the same for the marks that turn about his feet, deg from the upright
const stop = ({ B, asks: ask, on, line, a }, at) => { if (at !== at) return null; const w = 0.03 + 0.05 * a, over = Math.abs(ask) > Math.abs(at) && ask * at > 0; line(at, fade(LESS, a), w); if (over && on) { const n = Math.max(2, Math.min(14, Math.ceil(Math.hypot(...on(ask).map((q, i) => q - on(at)[i])) / 0.12))); for (let i = 0; i < n; i++) B.line(...on(at + (ask - at) * i / n), ...on(at + (ask - at) * (i + 1) / n), fade(LESS, 0.5 * a), 0.07); /* what was asked and is not given */ } return line(at); };
const ACTING = {
  // What water and feet hold: the end on the law's own axis, and in every law the rail that is in the water, for there it lets go
  holds(K) { const { B, put, v, s, a } = K, m = v('footX') - v('orgX'), y = v('deck') + 0.03; B.line(...put(m - 0.7, y, 0.3 * s), ...put(m + 0.7, y, 0.3 * s), fade(LESS, a), 0.03 + 0.09 * a); return stop(K, K.mark === 'rays' ? v('act.holds.n') : K.hold); }, cap: K => stop(K, K.v('law.cap')),
  // With help: what the same thumb asks for without it
  helped: K => K.v('act.helped.n') === K.v('act.helped.n') && K.v('law.ask') === K.v('law.ask') /* Line: no thumb, no line, and no place for it */ ? (K.line(K.v('act.helped.n'), fade(LESS, K.a), 0.03 + 0.03 * K.a), K.line(K.v('act.helped.n'))) : null,
  // Both rails by the water they have: green holds, orange has none. The name stands by the weaker one
  grip({ B, v, put, a }) { const m = v('footX') - v('orgX'), y = v('deck') + 0.04, g = [v('law.grip.l'), v('law.grip.r')], z = [-0.36, 0.36]; for (const i of [0, 1]) B.line(...put(m - 0.8, y, z[i]), ...put(m + 0.8, y, z[i]), fade(MORE.map((q, j) => LESS[j] + (q - LESS[j]) * g[i]), a), 0.03 + 0.06 * a); return put(m + 0.5, y, 0.36 * Math.tanh((g[0] - g[1]) / 0.25)); /* the name goes across, it does not jump over */ },
  // The rail that waits: its outline, filled as far as it is let in; what his feet are given on the law's own axis; and where the hill pulls the board, by which he is given it, across the board on the water
  waits({ B, v, s, put, foot, spot3, on, line, asks, a, mark }) {
    // Bite's fan shows the thumb. The hill acts on the edge after the
    // law change blends it, which can still be on the previous rail.
    const edge = mark === 'fan' ? v('law.rail') : asks;
    const rail = mark === 'fan' ? Math.sign(edge) || s : s;
    const m = v('footX') - v('orgX'), y = v('deck') + 0.04, set = v('law.set'), c = fade(LESS, a), x0 = m - 0.7, x1 = m + 0.7, z0 = 0.2 * rail, z1 = 0.32 * rail, n = v('act.waits.n'); for (const z of [z0, z1]) B.line(...put(x0, y, z), ...put(x1, y, z), c, 0.03); for (const x of [x0, x1]) B.line(...put(x, y, z0), ...put(x, y, z1), c, 0.03); if (set > 0.02) B.line(...put(x0, y, (z0 + z1) / 2), ...put(x0 + 1.4 * set, y, (z0 + z1) / 2), c, 0.1);
    // This signed turn is across the face along b, independent of body lean.
    const hill = v('law.hill');
    if (v('law.transfer') === 1 && Math.abs(hill) > 0.2) {
      const p = spot3(0, Math.max(-2, Math.min(2, hill / 3)), 0);
      B.line(...foot, ...p, c, 0.05);
      B.arrow(...foot, ...p.map((q, i) => q - foot[i]), c);
    }
    if (n !== n || edge !== edge) return null;
    line(n, c, 0.03 + 0.03 * a);
    if (on) for (let i = 0; i < 8; i++) B.line(...on(edge + (n - edge) * i / 8), ...on(edge + (n - edge) * (i + 1) / 8), fade(LESS, 0.6 * a), 0.03 + 0.08 * a);
    return line(n);
  },
  late({ B, v, on, line, thumb, asks, a, mark }) {
    // A centred Bite thumb can still have a nonzero blended edge.
    const n = v('act.late.n'), g = v('act.waits.n'), ask = !thumb && mark !== 'fan' ? 0 : g === g ? g : asks /* what the hill holds back is told as that, and not as his wait */; if (n !== n || asks !== asks) return null; line(n, fade(GOES, a), 0.035); if (on) { const m = 10; for (let i = 0; i < m; i++) B.line(...on(ask + (n - ask) * i / m), ...on(ask + (n - ask) * (i + 1) / m), fade(GOES, a), 0.03 + 0.1 * a); } /* what is still to come, from what is given to here */ return line(n); },
  // His weight on the board, square to the water: light, at the lip, it goes orange; the thin line is as much as he weighs
  light({ B, v, foot: o, tip, mark, a }) { const L = v('act.light.n'), to = r => tip(0, r * PUSH); B.line(...o, ...to(1), fade(LESS, 0.4 * a), 0.02); B.line(...o, ...to(Math.max(0.05, L)), fade(LESS, a), 0.04 + 0.05 * a); return mark === 'push' ? null : to(1); },
  pressed({ B, v, foot: o, tip, mark, a }) { const L = v('act.pressed.n'), to = r => tip(0, r * PUSH); B.line(...o, ...to(1), fade(MORE, 0.4 * a), 0.02); B.line(...o, ...to(Math.max(0.05, L)), fade(MORE, a), 0.04 + 0.05 * a); return mark === 'push' ? null : to(1); },
  slow({ B, lean: up, a }) { const z = 0; B.line(...up(z, 0.3), ...up(z, POLE), fade(LESS, a), 0.03 + 0.03 * a); return up(z, 0.5); },
  low({ B, tip: up, a }) { const z = 0, e = up(z, 0.4), f = up(z + 90, 0.3).map((q, i) => q - up(z, 0)[i]); B.line(...e.map((q, i) => q - f[i]), ...e.map((q, i) => q + f[i]), fade(LESS, a), 0.06); return e; },
  // The water across the board, on the side where the law has no fan: as it lies at this moment, solid; as he feels it, thin, over the whole width; and the gap between them, filled
  feels({ B, v, foot, tip: up, s, a }) { const n = v('act.feels.n'), q = 90 * s, c = fade(WATER, a), m = Math.max(2, Math.ceil(Math.abs(n) / 1.5)); B.line(...up(n - 90, FELT), ...up(n + 90, FELT), c, 0.04 + 0.03 * a); B.line(...up(-90, FELT), ...up(90, FELT), fade(PALE, 0.8 * a), 0.02); for (let i = 1; i < m; i++) B.line(...foot, ...up(n * i / m + q, FELT * 0.94), fade(WATER, 0.28 * a), 0.05); return up(n + q, FELT); },
  hips({ B, v, foot, side, up, a }) { const n = v('act.hips.n'), o = up(v('lean.got'), 1), l = 0.35 + Math.min(0.8, Math.abs(n) / 200), s = Math.sign(n) || 1, c = fade(MORE, a), d = [side[0] * s * l, 0, side[1] * s * l]; B.line(...o, ...o.map((q, i) => q + d[i]), c, 0.05); B.arrow(...o, ...d, c); return o.map((q, i) => q + d[i]); },
  aside({ B, v, put, a }) { const z = v('act.aside.n') / 100, m = v('footX') - v('orgX'), y = v('deck') + 0.05, c = fade(MORE, a); for (const x of [m - 0.35, m + 0.35]) B.line(...put(x, y, 0), ...put(x, y, z), c, 0.05); B.line(...put(m - 0.35, y, z), ...put(m + 0.35, y, z), c, 0.04); return put(m + 0.35, y, z); },
  folds({ B, v, up, along, a }) { const n = v('act.folds.n'), o = up(v('lean.got'), 1.15), l = (0.35 + Math.min(0.8, Math.abs(n) / 200)) * (Math.sign(n) || 1), c = fade(MORE, a), d = [along[0] * l, 0, along[1] * l]; B.line(...o, ...o.map((q, i) => q + d[i]), c, 0.05); B.arrow(...o, ...d, c); return o.map((q, i) => q + d[i]); },
  // His weight along the board, on the deck: from where he stands by himself to where the thumb has sent it
  walks({ B, v, put, a }) { const n = v('act.walks.n') / 100, m = v('footX') - v('orgX'), y = v('deck') + 0.05, c = fade(MORE, a), o = put(m, y, 0), e = put(m + 2 * n, y, 0) /* twice as far, or his feet hide it */; B.line(...o, ...e, c, 0.05); B.arrow(...o, ...e.map((q, i) => q - o[i]), c); return e; },
  // He catches himself: from the place where a steady turn wants the pressure to the place where he presses, three times as far
  catch({ B, v, put, a }) { const m = v('footX') - v('orgX'), y = v('deck') + 0.06, x = v('step.x') / 100, z = v('step.z') / 100, c = fade(MORE, a), o = put(m + x, y, z), e = put(m + x + 3 * (v('along.got') / 100 - x), y, z + 3 * (v('across.got') / 100 - z)); B.dot(...o, c, 0.09); B.line(...o, ...e, c, 0.03 + 0.03 * a); B.arrow(...o, ...e.map((q, i) => q - o[i]), c); return e; },
  skids({ B, v, put, a }) { const m = v('footX') - v('orgX'), y = v('deck') + 0.05, l = Math.min(0.4, 0.1 + v('act.skids.n') / 40), c = fade(LESS, a); for (const x of [m - 0.35, m + 0.35]) for (const s of [-1, 1]) B.line(...put(x, y, s * 0.06), ...put(x, y, s * (0.06 + l)), c, 0.05); return put(m - 0.35, y, l); },
  // In his legs: a bar beside him from the deck to his hips, thicker the more he braces; an arrow for the way they stretch or fold
  braces({ B, v, up, along, a }) { const z = v('lean.got'), d = along.map(q => q * 0.35), p = r => { const o = up(z, r); return [o[0] + d[0], o[1], o[2] + d[1]]; }, n = v('act.braces.n'), c = fade(n < 0 ? LESS : MORE, a); B.line(...p(0.1), ...p(0.85), c, 0.04 + 0.05 * a); return p(0.85); },
  strokes({ B, v, up, along, a }) { const z = v('lean.got'), n = v('act.strokes.n'), d = along.map(q => q * -0.35), p = r => { const o = up(z, r); return [o[0] + d[0], o[1], o[2] + d[1]]; }, o = p(n > 0 ? 0.3 : 0.9), e = p(n > 0 ? 0.9 : 0.3), c = fade(MORE, a); B.line(...o, ...e, c, 0.05); B.arrow(...o, ...e.map((q, i) => q - o[i]), c); return e; },
  // His shoulders from above: the line through them, against the one straight across his way
  turns({ B, v, up, side, along, a }) { const n = v('act.turns.n') / 57.29578, o = up(v('lean.got'), 1.4), c = fade(MORE, a), p = (h, r) => [o[0] + (side[0] * Math.cos(h) - along[0] * Math.sin(h)) * r, o[1], o[2] + (side[1] * Math.cos(h) - along[1] * Math.sin(h)) * r]; B.line(...p(0, -0.45), ...p(0, 0.45), fade(PALE, 0.5 * a), 0.02); B.line(...p(n, -0.5), ...p(n, 0.5), c, 0.03 + 0.03 * a); return p(n, 0.5); },
  // The low rail: green as much of it as has a dry deck above; paler and longer before that, as he slows down to it. It goes across with his edge, it does not jump over
  runs({ B, v, put, a }) { const n = v('act.runs.n'); if (n !== n) return null; const t = Math.min(1, Math.max(0, n - 1.5)), dry = t * t * (3 - 2 * t), m = v('footX') - v('orgX'), y = v('deck') + 0.05, z = 0.27 * Math.tanh((v('edge.got') || 0) / 4), bar = (l, c, w) => { if (l > 0.01) B.line(...put(m - 0.8 * l, y, z), ...put(m + 0.8 * l, y, z), c, w); }; bar(1, fade(LESS, 0.5 * a), 0.02); bar(Math.min(1, n / 6), fade(MORE, 0.4 * a), 0.05); bar(dry, fade(MORE, a), 0.05 + 0.04 * a); return put(m + 0.8, y, z); },
  // Without a thumb, on the water before him: from where he points, how far the slope alone would turn him in SOON s, and inside it, gold, how far he turns as he does now. What is between them his edge does
  slope({ B, v, foot, side, along, a }) { const p = (r, g) => { const h = g * SOON / 57.29578; return [foot[0] + (along[0] * Math.cos(h) + side[0] * Math.sin(h)) * r, foot[1] - 0.1, foot[2] + (along[1] * Math.cos(h) + side[1] * Math.sin(h)) * r]; }, arc = (r, g, c, w) => { const N = 10; for (let i = 0; i < N; i++) B.line(...p(r, g * i / N), ...p(r, g * (i + 1) / N), c, w); B.line(...p(r - 0.12, g), ...p(r + 0.12, g), c, w); }, n = v('act.slope.n'), got = v('turn.got'); if (n !== n) return null; B.line(...p(2, 0), ...p(2.9, 0), fade(PALE, 0.5 * a), 0.02); const full = Math.min(1, a / 0.55); /* at its most without any gap to see through: the pieces of an arc overlap, and showed as beads */ arc(2.7, n, fade(WATER, full), 0.04 + 0.05 * a); if (got === got) arc(2.3, got, fade(GOT, full), 0.03 + 0.04 * a); return p(2.7, n); },
  // From the tip of the deck to the water, as long as it is: pale, and orange as it comes down to it
  nose({ B, v, put, a }) { const n = v('act.nose.n') / 100, x = v('tip.x'), low = Math.min(1, v('act.nose')); if (n !== n || x !== x) return null; const p = put(x, v('tip.y'), 0), c = fade(PALE.map((q, j) => q + (LESS[j] - q) * low), a); B.line(...p, p[0], p[1] - n, p[2], c, 0.02 + 0.04 * low); B.line(p[0] - 0.1, p[1] - n, p[2], p[0] + 0.1, p[1] - n, p[2], c, 0.02 + 0.02 * low); B.line(p[0], p[1] - n, p[2] - 0.1, p[0], p[1] - n, p[2] + 0.1, c, 0.02 + 0.02 * low); return p; },
  steps({ B, v, put, a }) { const n = v('act.steps.n'), m = v('footX') - v('orgX'), y = v('deck') + 0.05, l = Math.sign(n) * Math.min(0.6, 0.2 + Math.abs(n) / 60), c = fade(MORE, a); for (const z of [-0.14, 0.14]) { const o = put(m, y, z), e = put(m + l, y, z); B.line(...o, ...e, c, 0.04); B.arrow(...o, ...e.map((q, i) => q - o[i]), c); } return put(m + l, y, 0.14); },
  // The model reports a magnitude. Mark its entry, without inventing a horizontal force.
  hand({ B, v, up, a }) {
    if (!(v('act.hand.n') > 0)) return null;
    const entry = [v('hand.x'), v('hand.y'), v('hand.z')];
    const p = entry.every(Number.isFinite) ? entry : up(v('lean.got'), 1.1);
    B.dot(...p, fade(MORE, a), 0.06 + 0.12 * a);
    return p;
  },
  // His feet are at the edge of where they can press: the rail lights up along his stance
  reach({ B, v, put, a }) { const s = v('act.reach.n') < 0 ? 'lo' : 'hi', z = v(`across.${s}`) / 100, m = v('footX') - v('orgX'), y = v('deck') + 0.04; if (z !== z) return null; B.line(...put(m - 0.5, y, z), ...put(m + 0.5, y, z), fade(LESS, a), 0.04 + 0.08 * a); return put(m - 0.5, y, z); },
  // The rail lets go: strokes out from it, the way the board slides
  slips({ B, v, foot, side, along, a }) { const s = Math.sign(v('edge.got')) || 1, c = fade(LESS, a), p = (f, q) => [foot[0] - side[0] * s * q + along[0] * f, foot[1] + 0.05, foot[2] - side[1] * s * q + along[1] * f]; for (const f of [-0.6, 0, 0.6]) B.line(...p(f, 0.35), ...p(f, 0.35 + 0.7 * a), c, 0.06); return p(-0.6, 0.4 + 0.7 * a); },
  // How much of his balance is used up: a ring around his feet that closes
  balance({ B, v, foot, a }) { const u = Math.min(1, v('act.balance.n') / 100), n = 28, c = fade(LESS, a), p = i => { const h = i / n * 2 * Math.PI; return [foot[0] + Math.cos(h) * 0.75, foot[1] + 0.12, foot[2] + Math.sin(h) * 0.75]; }; for (let i = 0; i < n * u; i++) B.line(...p(i), ...p(Math.min(i + 1, n * u)), c, 0.03 + 0.04 * a); return p(0); }
};
export const HELP = new Set(['hips', 'aside', 'folds', 'walks', 'catch', 'pressed', 'braces', 'strokes', 'turns', 'steps', 'hand', 'pumps', 'gives', 'beats']); const OWN = new Set(['late', 'helped', 'waits']) /* told in the law's own unit; and HELP: help, not a limit */, inUnit = (law, x) => law.unit === 'g' ? num(x, ' g', 2) : law.unit === 'cm' ? num(x, ' cm') : law.id === 'curve' ? bendText(x) : num(x, '\u00b0'), deg = n => num(n, '\u00b0'), SAID = { cap: () => `never more than ${Math.round(MOST_EDGE * 57.3)}\u00b0 of edge`, light: n => `light \u00d7${n.toFixed(1)}`, aside: n => `feet over ${num(Math.abs(n), ' cm')}`, pressed: n => `pressed \u00d7${n.toFixed(1)}`, runs: n => { const t = Math.min(1, Math.max(0, n - 1.5)); return `rail dry ${Math.round(100 * t * t * (3 - 2 * t))}%`; }, nose: n => `nose ${num(n, ' cm')}`, slope: n => `slope turns him ${deg(Math.abs(n))}/s`, braces: n => `legs brace ${n < 0 ? '\u2212' : '+'}${Math.round(Math.abs(n))}%`, strokes: n => `legs ${n < 0 ? 'fold' : 'stretch'}`, turns: n => `shoulders ${deg(Math.abs(n))}`, steps: n => `steps ${n < 0 ? 'back' : 'forward'}`, hand: n => `hand ${num(n, ' N')}`, grip: n => `grip ${Math.round(n)}%`, feels: n => `water now ${deg(n)}`, walks: n => `weight ${num(Math.abs(n), ' cm')} ${n < 0 ? 'back' : 'forward'}`, folds: n => `folds ${n < 0 ? 'back' : 'forward'}`, balance: n => `balance ${Math.round(n)}%` };
// Where e of the law's own unit lies, on the axis of its mark. on: a point, or null where there is no axis; line: draws the mark's own line there, and says where its name stands
function axis({ B, v, s, foot, tip, lean, turnTo, spot3, reachSpot, bend }, mark) {
  if (mark === 'rays') { const q = -90 * s; return { asks: v('edge.ask'), on: e => tip(e + q, RAIL * 0.9), line(e, c, w) { if (c) B.line(...tip(e + q, 0.15), ...tip(e + q, RAIL + 0.15), c, w); return tip(e + q, RAIL + 0.15); } }; } // Line has its edge in the small fan at the rail, not on the compass: that one tells the course
  if (mark === 'fan' || mark === 'poles') { const up = mark === 'fan' ? tip : lean, q = mark === 'fan' ? -90 * s : 0, R = mark === 'fan' ? 2.2 : POLE - 0.1; return { asks: v('law.ask'), on: e => up(e + q, mark === 'fan' ? 1.8 : BODY + 0.4), line(e, c, w) { if (c) B.line(...up(e + q, mark === 'fan' ? 0.2 : 0.5), ...up(e + q, R), c, w); return up(e + q, R); } }; }
  if (mark === 'circle') return { asks: v('law.ask'), on: null, line: (e, c, w) => bend(e, c, w, true).at(-1) };
  if (mark === 'push' || mark === 'reach') {
    // A stop crosses its own scale. Force uses the surface tangent and
    // Press uses the outward normal through the stance, even on a bank.
    const at = mark === 'push'
      ? (g, d) => spot3(.25+d, g*PUSH, .06)
      : (cm, d) => reachSpot(cm, v('law.high')/100+.15+d);
    return { asks:v('law.ask'), on:e=>at(e,0), line(e,c,w) {
      const top=at(e,.4);
      if (c) B.line(...at(e,-.4),...top,c,w);
      return top;
    } };
  }
  return null;
}
// The followed surface basis is s_x = t, s_y = b, s_z = −n. The outward ray is −s_z. P, the push of the water through the board, in g, and the edge between n and P, about t: what he has as an arc, what is asked as a tick in it. Over his head what his balance works with: where he aims his body, and his body. In balance and at rest they lie on each other
const AXIS = 1.1;
// Paired at the fixed deck station of a single supported solve. Draw it
// even when the ground track is too short to define a travel direction.
function drawAxes(B,names,v,off,
    now,bands) {
  const axes=measuredAxes(v);
  if(!axes)return false;
  const {origin,b,s,pitch,roll}=axes;
  const both=enabled(off,'fr.axes');
  const ray=(u,r)=>origin.map((x,j)=>x+r*u[j]);
  const mark=(p,text,board)=>{
    now.at=board?'mass.axes':'fr.axes';
    B.line(...origin,...p,board?GOT:PALE,.022);
    names.push({guide:true,from:origin,p,text,ink:board?'got':'',to:board?1:-1,mark:'frame'});
  };
  const degrees=a=>{
    const d=Math.round(a*1800/Math.PI)/10;
    return (d>0?'+':'')+d.toFixed(1)+'°';
  };
  const x=ray(b.x,1.42), y=ray(b.y,1.42);
  if(both){
    const tx=ray(s.x,AXIS),ty=ray(s.y,AXIS);
    mark(tx,'s_x nose',false);
    mark(ty,'s_y right',false);
    mark(ray(s.z,-PUSH),'−s_z outward',false);
    {
      angleBetween(B,bands,origin,tx,x,PALE,GOT,.50*AXIS,.63*AXIS);
      angleBetween(B,bands,origin,ty,y,PALE,GOT,.77*AXIS,.90*AXIS);
    }
  }
  mark(x,both?'b_x pitch '+degrees(pitch):'b_x nose',true);
  mark(y,both?'b_y roll '+degrees(roll):'b_y right',true);
  mark(ray(b.z,-1.78),'−b_z up',true);
  return true;
}

function framed({ bands, hidden, B, v, names, foot, up, tip, spot3, bend, law, s, thumb }, P, S, now, paired) {
  now.at = 'fr.axes';
  if (!paired) for (const [p, text, to] of [[spot3(0, 0, PUSH), '−s_z outward', -s], [spot3(AXIS, 0, 0), 's_x nose', 1], [spot3(0, AXIS, 0), 's_y right', 1]]) { B.line(...foot, ...p, fade(PALE, 0.7), 0.02); names.push({ from: foot, p, text, ink: '', to }); }
  // The pressure origin only exists while the legs carry positive load.
  const body = v('fr.legSolved') > 0 ? v('lean.got') : NaN;
  // Only repeat outward at the top when there is a lean to compare.
  if (!hidden.has('fr.aim') || (!hidden.has('fr.body') && Number.isFinite(body)))
    B.line(...spot3(0, 0, BODY + 0.2), ...spot3(0, 0, POLE), PALE, 0.045);
  // All endpoints are reconstructed from this logged step, including when scrubbing.
  // Thin contact lines are in world space. P and the dot show the two readings after
  // resolving at contact and expressing the filtered components in the rider's frame.
  const vector = (id, scale) => foot.map((x,i) => x + scale * v('fr.' + id + 'xyz'[i]));
  if (Number.isFinite(v('fr.rawx'))) {
    now.at = 'fr.sample';
    const contact = vector('normal', PUSH), sample = vector('raw', PUSH);
    B.line(...foot, ...contact, fade(PALE, 0.5), 0.014);
    B.line(...foot, ...sample, fade(WATER, 0.88), 0.022);
    B.dot(...sample, WATER, 0.064);
    now.at = 'fr.feel';
    const held = foot.map((q,j) => q + S[j]*PUSH);
    B.line(...foot, ...held, fade(GOES, 0.75), 0.032);
    B.dot(...held, GOES, 0.09);
  }
  // Demand is independent of the sound of load on an actual rail. Across
  // the nose the centre tick means 100% of the estimated available edge.
  const use = v('law.use'), near = v('law.near');
  if (Number.isFinite(use) && Number.isFinite(near) && (use > 0.8 || near > 0.01)) {
    now.at = 'fr.demand';
    const p = (x, height) => spot3(1.02, 0.78 * (x - 0.5), height);
    B.line(...p(0, 0.16), ...p(1, 0.16), fade(PALE, 0.65), 0.019);
    B.line(...p(0.5, 0.04), ...p(0.5, 0.28), PALE, 0.021);
    B.dot(...p(edgeRamp(0.8, 1.2, use), 0.22), WATER, 0.05);
    B.line(...p(0, 0.10), ...p(near, 0.10), LESS, 0.048);
    B.dot(...p(near, 0.10), LESS, 0.055);
  }
  // Beside the loaded rail, parallel to t. Thin with instantaneous balance,
  // thick with the same 100 ms balance reading heard through the water noise.
  now.at = 'fr.railCue';
  const rail = (value, offset, ink, width) => {
    const a = Math.abs(value), z = offset * Math.sign(value);
    if (a > 0) B.line(...spot3(-0.7, z, 0.1), ...spot3(-0.7 + 1.4*a, z, 0.1), fade(ink, a), width);
  };
  rail(v('fr.railRaw'), 0.53, WATER, 0.035);
  rail(v('fr.railCue'), 0.38, LESS, 0.085);
  // Two small rulers along n. At the tail the fluid and moving boundary are
  // different inputs. At the nose show the actual normal-load filter and clipping.
  const ruler = (x, scale, a, b, c) => {
    // A small step along the rail separates the stages even when values coincide.
    const left = spot3(x-0.11, 0, scale*a), mid = spot3(x, 0, scale*b), right = spot3(x+0.11, 0, scale*c);
    B.line(...spot3(x-0.11, 0, 0), ...left, fade(WATER,0.75), 0.023);
    B.line(...left, ...mid, LESS, 0.032);
    B.line(...mid, ...right, GOES, 0.022);
    B.dot(...left, WATER, 0.044); B.dot(...mid, LESS, 0.044); B.dot(...right, GOES, 0.044);
  };
  if (Number.isFinite(v('fr.bend'))) {
    now.at = 'fr.flow';
    ruler(-0.72, 0.15, v('fr.current'), v('fr.before'), v('fr.after'));
    now.at = 'fr.inertia';
    ruler(0.72, 0.4, v('fr.bend'), v('fr.bound'), v('fr.filtered'));
  }
  if (Number.isFinite(v('fr.onFeet'))) {
    // Equal-length rays show the competing roll errors from the same zero.
    // The dot moves from the tail end of the short scale to its nose end.
    now.at = 'fr.rise';
    const base = spot3(-0.22, 0, 0.08);
    const ray = (q, color, width) => {
      const tip = spot3(-0.22, 0.94*Math.sin(q), 0.08+0.94*Math.cos(q));
      B.line(...base, ...tip, color, width);
    };
    ray(v('fr.hands'), WATER, 0.065);
    ray(v('fr.feet'), GOES, 0.045);
    ray(v('fr.blended'), LESS, 0.025);
    B.line(...spot3(-0.48,0.22,0.08), ...spot3(0.04,0.22,0.08), WATER, 0.025);
    B.dot(...spot3(-0.48+0.52*v('fr.onFeet'),0.22,0.08), LESS, 0.06);
  }
  // Clearance is a vertical rate. The guard applies to the normal's
  // vertical component. Draw a separate bracket only when it acts.
  if (Number.isFinite(v('fr.gapRate'))) {
    now.at = 'fr.gap';
    const a = spot3(-0.42, -0.2, 0), b = spot3(-0.30, -0.2, 0);
    const raw = [a[0], a[1]+0.15*v('fr.gapRate'), a[2]];
    const felt = [b[0], b[1]+0.15*v('fr.gapFelt'), b[2]];
    B.line(...a, ...raw, WATER, 0.026); B.dot(...raw, WATER, 0.044);
    B.line(...b, ...felt, GOES, 0.026); B.dot(...felt, GOES, 0.044);
    const y = v('fr.vertical');
    if (y < 0.3) B.line(a[0], a[1]+y, a[2], a[0], a[1]+0.3, a[2], LESS, 0.04);
  }
  if (law.id === 'curve' || law.id === 'accel') {
    now.at = 'fr.cap';
    const raw = v('fr.feltLoad'), used = v('law.load');
    if (Number.isFinite(raw) && Number.isFinite(used)) {
      const a = spot3(0.20, 0, raw*PUSH), b = spot3(0.32, 0, used*PUSH);
      B.line(...a, ...b, LESS, 0.032);
      B.dot(...a, WATER, 0.045); B.dot(...b, LESS, 0.045);
    }
  }
  if (law.id === 'accel' && Number.isFinite(v('law.hold')) && Number.isFinite(v('law.holds'))) {
    // What a full thumb can ask, in g. Both use the same normal load as
    // the request. At zero thumb keep the side of the most recent input.
    now.at = 'fr.capacity';
    const instant = s * PULL * Math.abs(v('law.hold'));
    const full = s * PULL * v('law.load') * Math.tan(v('law.holds') * Math.PI/180);
    const raw = spot3(-0.42, instant * PUSH, 0.06), used = spot3(-0.20, full * PUSH, 0.06);
    B.line(...raw, ...used, fade(PALE, 0.7), 0.021);
    B.dot(...raw, WATER, 0.055);
    B.line(...used, ...spot3(0.73, full * PUSH, 0.06), LESS, 0.031);
    names.push({ from: foot, p: used, text: `full ${num(full, ' g', 2)}`, ink: '', to: s });
  }
  if (law.id === 'curve' && Number.isFinite(v('fr.rawCurve'))) {
    now.at = 'fr.rawCurve';
    bend(v('fr.rawCurve'), WATER, 0.022, true, 0.09);
  }
  if (law.id === 'curve' && v('fr.curveSpeed') < 3) {
    now.at = 'fr.floor';
    const a = spot3(0.3*v('fr.curveSpeed'), 0.24, 0), b = spot3(0.9, 0.24, 0);
    B.line(...spot3(0,0.24,0), ...a, WATER, 0.032); B.dot(...a, WATER, 0.045);
    B.line(...a, ...b, LESS, 0.032); B.dot(...b, LESS, 0.045);
  }
  now.at = 'fr.P'; const e = foot.map((q, j) => q + P[j] * PUSH), g = Math.hypot(...P); if (g > 0.05) { B.line(...foot, ...e, GOT, 0.05); B.arrow(...foot, ...P.map(q => q * PUSH), GOT); } // The number agrees with the arrow. Stabilize only the label's placement in chop.
  if (g > 0.05) names.push({ from: e, p: foot.map((q,j) => q+S[j]*PUSH), text: `P ${g.toFixed(1)} g`, ink: 'got', to: s });
  if (law.id !== 'bite' && law.id !== 'line') { now.at = 'fr.edge'; /* Bite and Line have it as their own mark, over the rail */ const got = v('edge.got'), ask = v('edge.ask'), r = 0.75, n = Math.max(2, Math.round(Math.abs(got) / 4)); if (got === got && g > 0.05) for (let i = 0; i < n; i++) B.line(...tip(got * i / n, r), ...tip(got * (i + 1) / n, r), GOT, 0.018, GOT); if (thumb && ask === ask) B.line(...tip(ask, r - 0.2), ...tip(ask, r + 0.45), ASK, 0.045); }
  const aim = v('aim'), pole = (at, a, c, wide, text, ink, to) => { if (a !== a) return; now.at = at; // A plumb-line angle loses a component on an inclined face. Use the actual aim.
    const atHeight = r => at === 'fr.aim' ? vector('aim',r) : up(a,r);
    const o = atHeight(BODY + 0.2), p = atHeight(POLE); B.line(...o, ...p, c, wide); names.push({ guide:true, from: o, p, text, ink, to }); }; /* each has its side: a name that goes by which is further over jumps, for they lie on each other most of the time */ pole('fr.body', body, GOT, .032, 'lean from pressure', 'got', -s);
  pole('fr.aim', aim, GOES, .032, 'aim', 'goes', s);
  if (!hidden.has('fr.aim') && !hidden.has('fr.body') &&
      Number.isFinite(aim+body+v('flat')))
    angleBetween(B,bands,foot,vector('aim',POLE),up(body,POLE),GOES,GOT,BODY+.2,POLE);
}
// At the transition into a live fall the plots close after Game has
// drawn that frame. A paused view or film owns both batches instead.
const live = new WeakSet();
export const hideScope = d => {
  handView.delete(d);
  d.clear(NAME);
  if (!live.delete(d)) d.clear(FALL);
};
// Which of two poles is named first, where they lie almost on each other: as they last stood clearly apart, APART degrees, by the log of the ride. The names used to go by the pictures drawn before, and a film, which begins elsewhere, had asked and got the other way round than the ride. Gives both angles of that moment
const APART = 2.5;
export function apart(S, i, a, b = '') { const law = S.v(i, 'law.id'), at = (j, id) => id ? S.v(j, id) : 0; for (let j = i; j >= S.from; j--) { if (S.v(j, 'law.id') !== law && law === law) break; const x = at(j, a), y = at(j, b); if (Math.abs(x - y) > APART) return [x, y]; } return [0, 0.01]; }
// What he has taken out of the picture by the key (legend.js) is not drawn, and its words go too. at: which thing is being drawn; one that ends with a dot is a mark of a law, and there the colour says which
const TINTS = [[ASK, 'ask'], [GOT, 'got'], [WATER, 'ref'], [LESS, 'less'], [MORE, 'more']], partOf = (at, tint) => at.endsWith('.') ? tint === 'less' ? 'act.holds' : at + tint : at;
// Angle comparisons check both keys before drawing. A single-colour
// scale uses its original ink at both ends and follows its own key.
function gate(raw, names, off, now) {
  const hid = c => off.has(partOf(now.at, TINTS.find(([q]) => q[0] === c[0] && q[1] === c[1])?.[1] || 'frame')), B = Object.create(raw); B.line = (...q) => { if ((q[8] && q[8] !== q[6]) || !hid(q[6])) raw.line(...q); }; B.arrow = (...q) => { if (!hid(q[6])) raw.arrow(...q); }; B.dot = (...q) => { if (!hid(q[3])) raw.dot(...q); };
  Object.defineProperty(names, 'push', { value: (...q) => Array.prototype.push.apply(names, q.filter(n => !off.has(partOf(now.at, n.text.startsWith('holds') ? 'less' : n.ink || 'frame')))) }); return B;
}
// Frozen at the loss solve. Nothing follows the body or predicts the
// eventual outcome of an air bail. The existing bail batch owns clearing.
function drawBalance(B, names, q, set) {
  const along = (p, v, s) => p.map((x,i)=>x+s*v[i]);
  const degrees = v => (Math.abs(v)*180/Math.PI).toFixed(2)+'°';
  const speed = x => (x >= .005 ? '+' : '')+(Math.abs(x)<.005 ? 0 : x).toFixed(2)+' m/s';
  const value = q.lateral ? q.side : q.fore;
  const direction = q.lateral ? value > 0 ? 'Right' : 'Left' : value > 0 ? 'Nose' : 'Tail';
  const tip = along(q.centre,q.limit,1.18);
  B.line(...q.centre,...tip,LESS,0.025);
  B.dot(...tip,LESS,0.09);
  B.line(...q.centre,...q.projected,GOT,0.045);
  B.line(...q.projected,...q.com,PALE,0.022);
  B.dot(...q.com,GOT,0.10);
  B.dot(...q.pressure,PALE,0.08);
  const limit = degrees(BALANCE_LIMIT);
  const reading = degrees(value) === limit ? '<0.01° past '+limit : degrees(value)+' · limit '+limit;
  names.push({from:q.centre,p:tip,text:direction+' balance '+reading,ink:'less',to:-1});
  const f = q.face, wet = !q.wet ? 'dry hull' : (q.wet < .005 ? '<1' : Math.round(q.wet*100))+'% wet';
  names.push({p:q.pressure,text:'At loss · '+wet+' · leg '+Math.round(q.legForce)+' N',ink:'got',to:1});
  // No force vectors from a later swim step. All velocity lines below
  // use 0.20 m per m/s. The axes and the short poles have fixed lengths.
  const pole = (o, axis, v, c) => {
    const p = along(o,axis,.20*v);
    B.line(...o,...p,c,.045);
    B.dot(...p,c,.075);
    return p;
  };
  if (set === 'feet' || set === 'all') {
    const deck = along(q.feet,q.deck,.62);
    B.line(...q.feet,...deck,GOES,.03);
    B.dot(...deck,GOES,.08);
    const tip = pole(q.com,q.right,q.across,WATER);
    const stretch = pole(q.feet,q.leg,q.extension,GOT);
    names.push({p:deck,from:q.feet,text:'Leg '+Math.round(q.tilt*180/Math.PI)+'° from deck normal',ink:'goes',to:-1});
    names.push({p:tip,from:q.com,text:'Across deck '+speed(q.across),ink:'ref',to:1});
    names.push({p:stretch,from:q.feet,text:'Length rate '+speed(q.extension),ink:'got',to:-1});
    const reach = Math.round(Math.abs(q.reach)*100)+' cm';
    names.push({p:q.feet,text:q.beyond ? 'Over reach '+reach+' · '+Math.round(q.beyond*1000)+' ms' : 'Reach left '+reach,ink:'goes',to:1});
  }
  if (!f || !(set === 'scene' || set === 'board' || set === 'all')) return;
  // White axes belong to the current fitted face, never the rolling
  // deck. t and b read fluid motion. n follows the moving boundary.
  B.dot(...f.p,WATER,.10);
  names.push({p:f.p,text:'Load on n '+f.load.toFixed(2)+' g',ink:'ref',to:-1});
  if (set === 'all') {
    const p = pole(q.com,f.b,f.riderSide,GOES);
    names.push({p,from:q.com,text:'Rider vs wet hull · b '+speed(f.riderSide),ink:'goes',to:1});
  }
  const axis = (v, x, label, c, ink, side) => {
    const p = along(f.p,v,.85);
    B.line(...f.p,...p,PALE,.024);
    pole(f.p,v,x,c);
    names.push({from:f.p,p,text:label+speed(x),ink,to:side});
  };
  axis(f.n,f.normal,'n · off face ',GOT,'got',-1);
  axis(f.t,f.along,'t · along water ',GOES,'goes',1);
  axis(f.b,f.side,'b · across water ',WATER,'ref',1);
}

// This layer follows the simulated body, including the time between two
// pictures. The recorded direction is dimensionless, the reaction is in N.
// A dim sole can be over the board without bearing any weight.
const FALL = 'bail';
export function showFall(d, frame, off = NOTHING, loss, set = 'ride') {
  if (off.has('fr.balanceLoss') || set === 'chain' || set === 'fly') loss = undefined;
  if (!frame && !loss) { d.clear(FALL); return null; }
  const B = d.batch(FALL, { scale: 1, width: 0.045, through: 0.65, min: 1.55, max: 6, casing: .55, fine: true, top: 6 }).reset();
  const names = [];
  if (loss) drawBalance(B,names,loss,set);
  if (!frame) return names;
  const { go, hips, head, hands, can, cover, reach, feet, force, depth, surface, support } = frame;
  const plus = (a, b, k = 1) => a.map((v, i) => v + k * b[i]);
  const pct = v => Math.round(100 * v) + '%';
  const ring = (p, radius, c, part) => {
    // Ring about the line from pelvis to head, laid across the shoulders.
    const right = frame.across, axis = plus(head, hips, -1);
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = a => a.map(v => v / (Math.hypot(...a) || 1));
    const forward = unit(cross(axis, right)), side = unit(cross(forward, axis));
    const at = u => plus(plus(p, forward, radius * Math.cos(u)), side, radius * Math.sin(u));
    const sweep = part * 2 * Math.PI, n = Math.ceil(part * 24);
    for (let i = 0; i < n; i++) B.line(...at(sweep * i / n), ...at(sweep * (i + 1) / n), c, 0.027);
  };
  if (!off.has('fr.aim')) {
    if (go) {
      const tip = plus(hips, go, 1.25);
      B.arrow(...hips, ...plus(tip, hips, -1), ASK, 0.058);
      names.push({ p: tip, from: hips, text: frame.entry ? 'into water' : 'aim', ink: 'ask', to: -1 });
    }
    if (reach > 0) for (const p of hands) B.dot(...p, fade(ASK, reach), 0.14);
    if (cover > 0) {
      ring(head, 0.23, fade(ASK, cover), 1);
      names.push({ p: head, text: 'cover ' + pct(cover), ink: 'ask', to: -1, a: cover });
    }
  }
  if (!off.has('fr.body')) {
    ring(hips, 0.32, soft(PALE), 1);
    ring(hips, 0.32, GOES, can);
    names.push({ p: hips, text: 'control ' + pct(can), ink: 'goes', to: 1 });
    if (frame.entry) {
      const e = frame.entry, move = e.move === 'ball' ? 'tuck' : e.move;
      const angle = e.move === 'ball' ? '' : ' · ' + Math.round(Math.acos(Math.min(1, Math.max(-1, e.alignment))) * 180 / Math.PI) + '° off';
      names.push({ p: head, text: move + ' ' + pct(e.effort) + angle, ink: 'ask', to: 1 });
      names.push({ p: frame.com, text: 'pose ' + Math.round(100 * e.errorM) + ' cm off', ink: 'got', to: 1 });
    }
  }
  if (frame.strikes && !off.has('fr.sample')) {
    // One line per joint, 4 cm per N·s. Only intent and push use
    // arrows. A pale dot alone means position correction without recoil.
    const net = [0, 0, 0];
    for (const { p, impulse } of frame.strikes) {
      const j = Math.hypot(...impulse);
      B.dot(...p, j ? GOT : PALE, 0.09);
      if (j) {
        const tip = plus(p, impulse, 0.04);
        B.line(...p, ...tip, GOT, 0.035);
        B.dot(...tip, GOT, 0.055);
      }
      for (let k = 0; k < 3; k++) net[k] += impulse[k];
    }
    names.push({ p: frame.com, text: 'board ' + num(Math.hypot(...net), ' N·s', 2), ink: 'got', to: 1 });
  }
  if (feet && force && !off.has('feet') && !off.has('fr.sample')) {
    const total = feet[0].load + feet[1].load;
    for (const foot of feet) B.dot(...foot.p, foot.load > 0 ? GOT : foot.on ? PALE : soft(WATER), 0.085 + 0.10 * foot.load / (total || 1));
    if (total > 0) {
      const origin = feet[0].p.map((v, i) => v + (feet[1].p[i] - v) * feet[1].load / total);
      const direction = force.map(v => v / 1200);
      B.arrow(...origin, ...direction, GOT, 0.065);
      names.push({ p: plus(origin, direction), from: origin, text: 'push ' + Math.round(Math.hypot(...force)) + ' N', ink: 'got', to: 1 });
      const leg = frame.leg;
      if (leg) {
        // Speeds share the same origin and scale, 0.30 m per m/s.
        // Only the force and the original intention have arrowheads.
        const pole = (v, tint, size) => {
          const p = plus(origin, v, 0.30);
          B.line(...origin, ...p, tint, 0.025);
          B.dot(...p, tint, size);
          return p;
        };
        const up = plus(origin, leg.normal, 0.45);
        B.line(...origin, ...up, PALE, 0.024);
        const normalSpeed = leg.relative.reduce((sum, v, i) => sum + v * leg.normal[i], 0);
        const input = plus(leg.relative, leg.normal, leg.gain - normalSpeed);
        const tip = pole(leg.relative, WATER, 0.075);
        const rawSpeed = pole(input, PALE, 0.06), response = pole(leg.feedback, LESS, 0.07);
        B.line(...tip, ...rawSpeed, soft(WATER), 0.022);
        B.line(...rawSpeed, ...response, soft(LESS), 0.022);
        const filtered = leg.feedback.reduce((sum, v, i) => sum + v * leg.normal[i], 0);
        names.push({ p: response, from: origin, text: 'gain ' + num(leg.gain, '', 1) + ' → ' + num(filtered, ' m/s', 1), ink: 'less', to: 1 });
        if (leg.bending) {
          names.push({ p: up, text: 'bend ' + pct(leg.balance), ink: 'ref', to: 1 });
        } else {
          const raw = pole(leg.request, ASK, 0.085), drive = pole(leg.drive, GOES, 0.055);
          B.line(...raw, ...drive, soft(GOES), 0.022);
          names.push({ p: drive, from: origin, text: 'drive ' + num(Math.hypot(...leg.drive), ' m/s', 1), ink: 'goes', to: 1 });
        }
      }
      if (support !== undefined) {
        ring(origin, 0.17, soft(PALE), 1);
        ring(origin, 0.17, GOT, support);
        names.push({ p: origin, text: 'support ' + pct(support), ink: 'got', to: -1 });
      }
    }
  }
  if (surface && depth > 0 && Number.isFinite(depth) && !off.has('fr.flow')) {
    const bed = plus(surface, [0, -depth, 0]);
    B.line(...surface, ...bed, soft(WATER), 0.022);
    for (const p of [surface, bed]) B.dot(...p, WATER, 0.10);
    names.push({ p: surface, text: 'depth ' + num(depth, ' m', 1), ink: 'ref', to: 1 });
  }
  return names;
}

// All angles use the logged tangent and normal, also when scrubbing.
// Exaggerate deviations from the transported reference, never the basis.
function proneMarks(B, v, { board: b }, names, now) {
  const a = v('veer.on');
  if (!(a > 0)) return;
  const plus = (p, d, scale) => p.map((x,i) => x + scale*d[i]);
  const limit = (id, x, text) => {
    const gain = v(id);
    if (!(gain < 1)) return;
    now.at = id;
    const at = h => plus(b.p, turn(b.q, [x,h,0]), 1);
    const p = at(0.12+0.6*gain);
    B.line(...at(0.12), ...at(0.72), fade(PALE,a), 0.02);
    B.dot(...p, fade(LESS,a), 0.06);
    names.push({p, text: text + ' ' + Math.round(gain*100) + '%', ink:'less', a:a*(1-gain)});
  };
  limit('veer.contact', -0.7, 'contact');
  limit('veer.projection', 0.7, 'projection');
  if (!(v('veer.contact') * v('veer.projection') > 0)) return;
  const coords = k => ['x','y','z'].map(axis => v('fr.' + k + axis));
  const F = lay(coords('n'), coords('t')), rad = Math.PI/180;
  const ask = v('veer.ask'), got = v('veer.got'), side = Math.sign(ask);
  const from = plus(plus(b.p, F.t, 1.7), F.n, 0.2);
  const ray = (id, angle, ink, c, text, to) => {
    now.at = 'veer.' + id;
    const p = plus(from, swing(F, (6*angle-got)*rad), id === 'way' ? 3.1 : 2.7);
    B.line(...from, ...p, fade(c,a), id === 'way' ? 0.025 : 0.05);
    names.push({from,p,text,ink,to,a:a**4});
  };
  ray('way', 0, '', PALE, 'recent direction', -side);
  ray('ask', ask, 'ask', ASK, `asked ${num(ask,'°')}`, side);
  ray('got', got, 'got', GOT, `nose ${num(got,'°')}`, -side);
  const o = plus(from, F.t, 1.3), act = v('veer.act');
  now.at = 'veer.rate';
  B.dot(...plus(o, F.b, 2*VEER.calm*rad*v('veer.rate')/VEER.near), fade(GOES,a), 0.05);
  now.at = 'veer.raw';
  B.line(...o, ...plus(o,F.b,2*v('veer.raw')), fade(WATER,a), 0.04);
  now.at = 'veer.act';
  if (act) B.arrow(...plus(o,F.n,0.12), ...plus([0,0,0],F.b,2*act), fade(MORE,a));
  const arm = v('veer.arm');
  if (arm) {
    now.at = 'veer.arm';
    const p = turn(b.q, [0.45,0.18,Math.sign(arm)*0.3]), d = turn(b.q, [0,0,6*arm]);
    const start = b.p.map((x,i) => x+p[i]);
    B.line(...start, ...start.map((x,i) => x+d[i]), fade(GOES,a), 0.055);
  }
}

// At the nose, a white sight on the instantaneous contact sheet, green
// water course and a gold transverse deck section. Positive bank dips right.
// Two parallel rulers follow the deck. Their x coordinates are actual
// board stations. The near ruler compares the pressure point to the
// moving feet. The far one separates the request from what he can do.
function pressureView(B, names, now, v,
  put, feet) {
  const q = v('stance.x'), split = Number.isFinite(v('press.stride'));
  if (!Number.isFinite(q) || (!split && !feet)) return;
  const m = v('footX') - v('orgX'), h = v('deck') + .105;
  const point = (s, z, up = 0) => put(m + s, h + up, z);
  const line = (x, y, z, color, width) => {
    if (Math.abs(y - x) > 1e-5) B.line(...point(x,z), ...point(y,z), color, width);
  };
  const cross = (s, z, color, len = .04) =>
    B.line(...point(s,z-len), ...point(s,z+len), color, .014);
  const cm = x => num(x * 100, '', 0);
  const p = key => v('press.' + key);
  now.at = 'stance.press';
  const back = v('along.lo') / 100, front = v('along.hi') / 100;
  const ask = v('along.ask') / 100, got = v('along.got') / 100;
  const limited = split ? p('limited') : Math.min(front, Math.max(back, ask));
  const near = .34;
  line(back, front, near, soft(PALE), .012);
  cross(back, near, PALE); cross(front, near, PALE);
  cross(q, near, WATER, .085);
  line(ask, limited, near, LESS, .023);
  line(q, got, near, GOT, .034);
  cross(ask, near, ASK, .07);
  B.dot(...point(limited, near), GOES, .047);
  B.dot(...point(got, near), GOT, .072);
  const delta = got - q, distance = Math.round(Math.abs(delta) * 100);
  const label = distance ? distance + ' cm ' + (delta < 0 ? 'aft' : 'forward') : 'centred';
  names.push({p:point(got,near),from:point(q,near),text:'Press ' + label,ink:'got',to:1});
  if (!split) return;
  // Raw thumb and filtered stride start at trim. The blue and green
  // portions add up to that stride. Coral is unavailable travel.
  now.at = 'stance.split';
  const z = -.35, trim = p('trim'), raw = trim + p('raw'), goal = p('goal');
  const elbow = trim + p('pressure'), base = p('base');
  line(p('lo'), p('hi'), z, soft(PALE), .013);
  cross(p('lo'), z, PALE); cross(p('hi'), z, PALE);
  cross(trim, z, WATER, .075);
  line(raw, goal, z - .065, soft(GOES), .016);
  cross(raw, z - .065, GOES, .022);
  line(trim, elbow, z, ASK, .038);
  line(elbow, goal, z, MORE, .038);
  B.dot(...point(elbow,z), ASK, .054);
  line(goal, base, z + .047, LESS, .023);
  B.dot(...point(base,z + .047), WATER, .047);
  names.push({p:point(elbow,z), from:point(trim,z), text:'Weight ' + cm(p('pressure')) +
    ' · step ' + cm(p('step')) + ' cm', ink:'ask', to:-1});
  now.at = 'stance.move';
  const lane = -.53, target = p('stepTarget');
  line(trim, p('stepTrim'), lane, LESS, .018);
  line(p('stepTrim'), target, lane, soft(MORE), .019);
  cross(target, lane, MORE, .055);
  // The rate ruler projects speeds by 0.1 s. Its length is a display
  // scale only. The dots are the same substep's request, cap and result.
  const origin = p('shiftBefore'), wish = (target - origin) / p('soft');
  const max = p('speedLimit'), cap = Math.min(max, Math.max(-max,wish));
  const speed = p('speed'), rate = u => origin + .1 * u;
  const capped = Math.abs(wish - cap) > .001, pushing = Math.abs(speed - cap) > .001;
  cross(q,lane,WATER,.064);
  cross(rate(p('previousSpeed')),lane,GOES,.032);
  line(rate(-max),rate(max),lane,soft(PALE),.01);
  cross(rate(-max),lane,PALE,.022); cross(rate(max),lane,PALE,.022);
  line(rate(wish),rate(cap),lane,LESS,.024);
  line(rate(cap),rate(speed),lane,GOES,.022);
  line(origin, rate(speed),lane,MORE,.036);
  B.dot(...point(rate(cap),lane), ASK,.046);
  B.dot(...point(rate(speed),lane), MORE,.061);
  const limit = (capped ? ' · speed limit' : '') + (pushing ? ' · ' + num(Math.sign(speed - p('previousSpeed')) * p('accelLimit'),' m/s²') : '');
  names.push({p:point(rate(speed),lane), text:'Feet ' + num(speed,' m/s',1) + limit, ink:'more', to:-1});
}

// Two actual rides from a common checkpoint. The short foot trails are
// positions in the world. Each arrow is a direction relative to the water
// at that board, not a subtraction between different tangent planes.
function drawPass(B, names, S, i) {
  const before=S.previous;
  if (!before || i*EACH<=before.start) return;
  const mark = (x, digits=0) => {
    if (!Number.isFinite(x)) return '—';
    const q=+x.toFixed(digits);
    return (q>0?'+':'')+q;
  };
  const feet = (log,j) => {
    if (!(log.v(j,'release.wet')>0)) return;
    const p=[log.v(j,'release.ox'),log.v(j,'release.oy'),log.v(j,'release.oz')];
    return p.every(Number.isFinite)?p:undefined;
  };
  const home=[S.v(i,'release.ox'),S.v(i,'release.oy'),S.v(i,'release.oz')];
  if (!home.every(Number.isFinite)) return;
  const note=(p,text,prior,slot,from) => {
    names.push({p,text,from,track:'try-'+(prior?'last-':'now-')+slot,
      ink:prior?'more':'got',to:prior?-1:1,mark:'frame'});
  };
  if (!before.current(i)) {
    if (i*EACH>before.end) note(home,'Last · '+(before.ending==='end'?'rode out':before.ending==='bail'?'bailed':before.ending || 'finished'),true,'end');
    return;
  }
  const draw = (log,prior) => {
    const tag=prior?'Last':'Now';
    if (prior && i*EACH>=before.airborne) {
      note(home,'Last · in air',true,'gap');
      return;
    }
    const paint=prior?MORE:GOT, q=feet(log,i);
    if (!q) {
      const wet=log.v(i,'release.wet');
      note(home,tag+' · '+(wet===0?'off water':'no sample'),prior,'gap');
      return;
    }
    let p=q;
    for (let j=i-1;j*EACH>before.start && j>=i-Math.round(.6*HZ);j--) {
      const a=feet(log,j);
      if (!a) break;
      if (!prior || !(j%2)) B.line(...p,...a,paint,.022);
      p=a;
    }
    const reading=courseAt(log,i,HZ);
    if (!reading) {
      note(q,tag+' · no direction',prior,'gap');
      return;
    }
    const { F, bank, change, travel }=reading;
    const angle=bank*Math.PI/180;
    // Stack the gauges above their own contact origins so two identical
    // passes remain legible and neither appears to be a second board.
    const hub=q.map((x,j)=>x+(prior?1.82:.92)*F.n[j]);
    const bar=side=>hub.map((x,j)=>x+side*(Math.cos(angle)*F.b[j]-Math.sin(angle)*F.n[j]));
    const tip=Array.from(travel.t,x=>1.36*x);
    const end=hub.map((x,j)=>x+tip[j]);
    B.line(...q,...hub,soft(paint),.012);
    B.line(...bar(-.62),...bar(.62),paint,.032);
    B.dot(...bar(.62),paint,.044);
    B.line(...hub,...end,paint,.029);
    B.arrow(...hub,...tip,paint);
    // The pad value is curved. Compare the actual signed rail request
    // and what reached the aim, both in the controller's followed frame.
    const raw=mark(log.v(i,'release.raw')*180/Math.PI,1);
    const sent=mark(log.v(i,'release.requested')*180/Math.PI,1);
    const hand=raw===sent?raw:raw+'→'+sent;
    const weight=before.fore(i,prior)*100;
    note(bar(prior?-.62:.62),tag+' · steer '+hand+'° · fore '+mark(weight)+'%',prior,'hand',hub);
    // A wet board can be coasting with the legs unloaded. Never
    // borrow a stance from the other ride or fall back to fixed feet.
    const v=id=>log.v(i,id);
    const loaded=v('fr.legSolved')>0;
    if (LAWS.some(l=>l.id==='bite' && l.log===v('law.n'))) {
      const pose=loaded ? leanPose(v,true) : undefined;
      if (pose) {
        // Centre the two indicators on this pass's actual bank bar.
        // Dashes are the filtered aim. Solid is the rider. Only the
        // origin is translated, both angles use this solve's followed n.
        const {angle,aim,sy,outward}=pose;
        const spoke=(a,w)=>hub.map((x,j)=>x+w*(outward[j]*Math.cos(a)+sy[j]*Math.sin(a)));
        for (let j=0;j<4;j++) B.line(...spoke(aim,.185*j),...spoke(aim,.185*j+.097),soft(paint),.022);
        const top=spoke(angle,.58);
        B.line(...hub,...top,paint,.033);
        note(top,'lean '+mark(angle*180/Math.PI,1)+'° · aim '+mark(aim*180/Math.PI,1)+'°',prior,'lean',hub);
      } else note(q,loaded?'no stance':'unloaded',prior,'gap',hub);
    } else {
      const press=loaded?mark(v('across.got'),1)+' cm':'unloaded';
      note(q,'press '+press,prior,'pressure',hub);
    }
    const turn=(i-Math.round(.1*HZ))*EACH>before.start && Number.isFinite(change)?' · turn '+mark(change,1)+'°':'';
    note(end,'bank '+mark(bank)+'°'+turn,prior,'path',hub);
  };
  draw(before,true);
  draw(S,false);
  note(home,before.change(i),false,'change');
  const later=before.later(i);
  if (later) note(home,later,false,'later');
}

function drawCourse(B, names, S, i, p, bands) {
  const sample = courseAt(S,i,HZ);
  if (!sample) return;
  const { F, travel, slip, bank, change } = sample;
  const point = (t, b, n) =>
    p.map((x,j) => x + t*F.t[j] + b*F.b[j] + n*F.n[j]);
  const o = point(1.32,0,.52), e = point(3.19,0,.52);
  B.line(...o,...e,PALE,.025);
  B.dot(...e,PALE,.044);
  B.line(...point(1.32,-.58,.52),...point(1.32,.58,.52),soft(PALE),.016);
  const a = bank*Math.PI/180;
  const rail = d => point(1.32,d*Math.cos(a),.52-d*Math.sin(a));
  B.line(...rail(-.46),...rail(.46),GOT,.041);
  B.dot(...rail(.46),GOT,.054);
  const v = Array.from(travel.t,x => 1.64*x);
  const end = o.map((x,j) => x+v[j]);
  {
    // Both measurements end on the same green direction. The inner
    // reference is the nose now, the outer one is earlier travel carried
    // over each intervening normal. Neither uses horizontal yaw.
    angleBetween(B,bands,o,e,end,PALE,MORE,.72,.94);
    if (Number.isFinite(change) && Math.abs(change)<180) {
      const was = swing(travel,-change*Math.PI/180);
      const at = r => o.map((x,j)=>x+r*was[j]);
      const old = at(1.48);
      angleBetween(B,bands,o,old,end,GOES,MORE,1.14,1.36);
      B.line(...at(1.02),...old,GOES,.022);
    }
  }
  B.line(...o,...end,MORE,.036);
  B.arrow(...o,...v,MORE);
  const signed = (x, scale = 1) => {
    if (!Number.isFinite(x)) return '—';
    const n = Math.round(scale*x)/scale;
    return (n>0 ? '+' : '') + n + '°';
  };
  // Three short readings can stay beside their own directions when
  // the thumb occupies half the screen. Keep the keys stable across zero.
  const tag = (id,from,p,angle,ink,to) =>
    names.push({track:COURSE+'.'+id,guide:true,readout:true,from,p,
      text:(id==='Turn'?'Rider turn':id)+' '+signed(angle,10),ink,to,mark:'frame'});
  tag('Off nose',o,e,slip,'',-1);
  tag('Turn',o,end,change,'more',1);
  tag('Bank',rail(-.46),rail(.46),bank,'got',1);
}

// Velocity triangle on the instantaneous contact plane. Use one scale
// (0.18 m per m/s) for all three arrows and at all times. A fixed-length
// heading, a filtered normal or a ground speed from a later pose would
// break this construction. Only the signed component along s_y is printed.
function drawDrift(B,names,v,p,bands) {
  const q=key=>v(COURSE+'.'+key);
  const rx=q('throughX'), ry=q('throughY'), ux=q('flowX'), uy=q('flowY');
  const n=[q('nx'),q('ny'),q('nz')], t=[q('tx'),q('ty'),q('tz')];
  if (![rx,ry,ux,uy,...n,...t].every(Number.isFinite)) return;
  const F=lay(n,t);
  const origin=p.map((x,j)=>x+1.15*F.n[j]);
  const offset=(x,y)=>origin.map((m,j)=>m+.18*(x*F.t[j]+y*F.b[j]));
  const through=offset(rx,ry), ground=offset(rx+ux,ry+uy);
  // The white crossbar ends in a dot to the right of the projected nose.
  const side=offset(0,3);
  B.line(...offset(0,-3),...side,PALE,.018);
  B.dot(...side,PALE,.035);
  B.dot(...origin,PALE,.042);
  const vector=(from,to,title,y,c,ink,place)=>{
    const d=to.map((x,j)=>x-from[j]);
    if (Math.hypot(...d)>1e-6) B.arrow(...from,...d,c,.023);
    const m=Math.round(10*y)/10;
    names.push({track:DRIFT+'.'+title,from,p:to,guide:true,readout:true,mark:'frame',
      text:title+' '+(m>0?'+':'')+m.toFixed(1),ink,to:place});
  };
  {
    const r=.18*Math.min(Math.hypot(rx,ry),Math.hypot(rx+ux,ry+uy));
    if(r>.09) angleBetween(B,bands,origin,through,ground,MORE,GOT,.48*r,.58*r);
  }
  vector(origin,through,'Through',ry,MORE,'more',-1);
  vector(through,ground,'Flow',uy,GOES,'goes',1);
  vector(origin,ground,'Ground',ry+uy,GOT,'got',-1);
}

// Physical roll about the board's nose through its mass centre. These
// axes rotate with the deck. The surface triad in drawFixedLean does not.
import { drawPumpPad, drawPumpLeg, drawPumpLoad } from './pumpview.js';
import { drawTwist, drawCouple } from './twistview.js';

// Shoulder trial. These are command rulers along the physical board right
// axis. None of them is drawn as a water force or a change of course.
export function drawThumbTurn(B, names, v,
  now) {
  const get = k => v('thumbTurn.'+k);
  const x=get('x'), goal=v('turn.target');
  if (!Number.isFinite(x) || !Number.isFinite(goal)) return;
  const vec=p=>['x','y','z'].map(k=>v('turn.'+p+k));
  const C=vec('c'),r=vec('r'),f=vec('f');
  if (![...C,...r,...f].every(Number.isFinite)) return;
  now.at='twist.pad';
  const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  const at=(y,t)=>C.map((a,i)=>a+y*u[i]+t*r[i]);
  const line=(p,q,c,w=.022)=>B.line(...p,...q,c,w);
  const tick=(y,t,c,h=.064)=>line(at(y-h,t),at(y+h,t),c);
  const rule=(y,span)=>{
    line(at(y,-span),at(y,span),soft(WATER),.014);
    for(const p of [-span,0,span]) tick(y,p,soft(PALE),.049);
  };
  const say=(y,t,caption,ink,tag)=>{
    names.push({p:at(y,t),from:at(y,0),text:caption,ink,beside:true,
      to:t<0?-1:1,track:'twist.pad.'+tag,mark:'frame'});
  };
  const sign=(n,d=1)=>{const a=+n.toFixed(d); return (a>0?'+':'')+a;};
  // The pad follows the main hand even while the pad itself is returning.
  const y=1.25;
  rule(y,.94);
  line(at(y,0),at(y,.94*x),ASK,.032);
  B.dot(...at(y,.94*x),ASK,.05);
  say(y,.94*x,(get('on')?'pad ':'lift ')+sign(100*x,0)+'%','ask','x');
  const follow=!!get('follow');
  if(!follow) {
    // Raw and capped pad speeds plus the filtered speed used by Lead.
    // atan is only a ruler. At the ±4/s stops the tick is halfway out.
    const speed=n=>1.88/Math.PI*Math.atan(n/4);
    const z=.81, raw=get('rate'), cap=get('capped'), smoothed=get('filtered');
    rule(z,.94);
    for(const d of [-4,4])tick(z,speed(d),LESS);
    line(at(z,0),at(z,speed(raw)),ASK,.025);
    if(raw!==cap)line(at(z,speed(cap)),at(z,speed(raw)),LESS,.033);
    tick(z,speed(raw),ASK);
    // Detached coral tick for a brief stop on the skipped 120 Hz command.
    const hit=get('rateHit');
    if(Number.isFinite(hit) && (raw===cap || hit*raw<0))tick(z-.13,speed(hit),LESS,.045);
    B.dot(...at(z,speed(smoothed)),MORE,.057);
    say(z,speed(raw),sign(raw)+'/s'+(raw===cap?'':' → '+sign(cap)),raw===cap?'ask':'less','raw');
    say(z,-Math.sign(raw||1)*.43,'60 ms '+sign(smoothed)+'/s','more','used');
  }
  // One thumb multiplies by 0.25 after the ±1 clamp. 70° per unit
  // twist gives ±17.5°. During a blend only the logged target is final.
  const z=follow ? .70 : .34, scale=.8, a=scale*get('steady'), b=scale*get('raw'),
    c=scale*get('bound'), t=scale*goal*180/Math.PI/17.5;
  rule(z,scale);
  line(at(z,0),at(z,a),ASK,.033);
  tick(z,a,ASK);
  if(!follow)line(at(z,a),at(z,b),MORE,.027);
  if (b!==c) {
    line(at(z,c),at(z,b),LESS,.041);
    tick(z,c,LESS);
    say(z,b,'limit '+sign(17.5*get('bound'))+'°','less','cap');
  }
  if (!follow) {
    const hit=get('aimHit');
    if (Number.isFinite(hit) && (b===c || hit*b<0))tick(z-.13,scale*hit,LESS,.045);
  }
  const blend=get('blend');
  if (blend<1)line(at(z,c),at(z,t),PALE,.021);
  B.dot(...at(z,t),GOT,.063);
  const mixing=blend<1?' · mix '+Math.round(100*blend)+'%':'';
  say(z,t,(follow?'Follow ':'Lead ')+sign(goal*180/Math.PI)+'°'+mixing,'got','goal');
}

function drawBoardRoll(B, names, v,
  off, now) {
  const roll=enabled(off,'mass.roll'), pressure=enabled(off,'mass.stops');
  if ((!roll && !pressure) || !Number.isFinite(v('roll.up'))) return;
  const vec=p=>['x','y','z'].map(c=>v(p+c));
  const Q=vec('mass.q'), f=vec('mass.f'), r=vec('mass.r');
  const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  const station=v('footX'), deck=v('roll.deckY');
  if (![...Q,...f,...r,station,deck].every(Number.isFinite)) return;
  const at=(x,y,z)=>Q.map((a,i)=>a+x*f[i]+y*u[i]+z*r[i]);
  const line=(p,q,c,w=.02)=>B.line(...p,...q,c,w);
  const signed=x=>{
    const n=+x.toFixed(1);
    return (n>0?'+':'')+n;
  };
  if (roll) {
    now.at='mass.roll';
    const X=at(-station,-deck,0);
    const tip=(radius,a)=>at(-station,radius*Math.cos(a)-deck,radius*Math.sin(a));
    line(at(-station-.7,-deck,0),at(-station+.7,-deck,0),WATER);
    B.dot(...X,PALE,.055);
    line(X,tip(1.59,0),soft(PALE));
    // The same angular scale for every signed moment. 50 N·m makes
    // a quarter of a right angle. No clipping or renormalizing per row.
    const arc=(radius,moment,caption,c,ink,side)=>{
      const a=.5*Math.atan(moment/50), end=tip(radius,a);
      for(let j=0;j<12;j++)line(tip(radius,a*j/12),tip(radius,a*(j+1)/12),c,.028);
      B.dot(...end,c,.058);
      // Put the caption beyond the tip as seen from this camera. A
      // signed rightward roll can appear on either side of the screen.
      names.push({p:end,from:tip(radius,0),text:caption+' '+signed(moment)+' N·m',ink,beside:true,
        to:a===0?side:Math.sign(a),track:'mass.roll.'+caption.replace(' ','-'),mark:'frame'});
    };
    arc(1.45,v('roll.foot'),'feet',GOT,'got',1);
    arc(1.15,v('roll.environment'),'outside',WATER,'ref',-1);
    arc(.85,-v('roll.gyro'),'gyro',ASK,'ask',-1);
    arc(.55,v('roll.cross'),'yaw link',MORE,'more',1);
    const a=v('roll.acceleration');
    names.push({p:X,text:'roll accel '+signed(a)+' rad/s²',ink:'',beside:true,
      to:a>=0?1:-1,track:'mass.roll.total',mark:'frame'});
  }
  if (pressure) {
    now.at='mass.stops';
    // Actual deck coordinates at the solve, in cm relative to fixed Q.
    // A small lift keeps the ink above the board without enlarging reach.
    const pt=(x,z)=>at(x*.01,.048,z*.01);
    const bounds=axis=>['lo','hi','ask','got'].map(k=>v(axis+'.'+k));
    const [aft,fore,ax,x]=bounds('along'),[left,right,az,z]=bounds('across');
    if (![aft,fore,ax,x,left,right,az,z].every(Number.isFinite)) return;
    const bx=Math.max(aft,Math.min(fore,ax)), bz=Math.max(left,Math.min(right,az));
    const ask=pt(ax,az), limit=pt(bx,bz), got=pt(x,z);
    line(pt(aft,z),pt(fore,z),WATER);
    line(pt(x,left),pt(x,right),WATER);
    for (const s of [aft,fore])line(pt(s,z-2),pt(s,z+2),PALE);
    for (const s of [left,right])line(pt(x-2,s),pt(x+2,s),PALE);
    const circle=a=>pt(ax+4*Math.cos(a),az+4*Math.sin(a));
    for(let j=0;j<16;j++)line(circle(Math.PI*j/8),circle(Math.PI*(j+1)/8),ASK,.012);
    if (ax!==bx || az!==bz) {
      line(ask,limit,LESS,.026);
      B.dot(...limit,LESS,.045);
      names.push({p:ask,text:'past reach '+Math.hypot(ax-bx,az-bz).toFixed(1)+' cm',
        ink:'less',to:az<0?-1:1,beside:true,track:'mass.stops.limit',mark:'frame'});
    }
    // Also mark the largest request missed between this and the preceding
    // chart row. Keep the old point deck-relative and separate from live ink.
    const peak=axis=>{
      const key='stop.'+axis;
      const ms=v(key+'Age'), d=v(key);
      if (!(ms>0) || !Number.isFinite(d)) return;
      const b=v(key+'Edge'), other=v(key+(axis==='fore'?'Side':'Fore'));
      if (![b,other].every(Number.isFinite)) return;
      const side=axis==='side';
      const spot=a=>side?pt(other,a):pt(a,other);
      const end=spot(b+d);
      for (let j=0;j<5;j++)line(spot(b+d*j/5),spot(b+d*(j+.55)/5),LESS,.016);
      B.dot(...end,LESS,.036);
      const dir=side?(d<0?'left':'right'):(d<0?'aft':'fore');
      const amount=Math.abs(d)<.05?'<0.5 mm':Math.abs(d).toFixed(1)+' cm';
      names.push({p:end,text:dir+' stop '+amount+' · '+Math.round(ms)+' ms ago',
        ink:'less',to:side?Math.sign(d):-1,beside:true,track:'mass.stops.'+axis,mark:'frame'});
    };
    peak('fore');
    peak('side');
    line(limit,got,PALE,.014);
    B.dot(...got,GOT,.062);
    names.push({p:got,text:'deck '+Math.round(v('roll.up'))+' N',ink:'got',
      to:z<0?-1:1,beside:true,track:'mass.stops.got',mark:'frame'});
  }
}

// Two equally long directions through Q. Instantaneous and followed
// surface normals are deliberately separate.
const ROLL_ONLY = new Set(['+mass.roll']);
const BODY_ONLY = new Set(['+mass.lean']);
// Balance and Loop must agree on stance, aim and reference planes.
// The supported sample from each pass is independent of the other one.
function leanPose(v,solo) {
  const aim=v('mass.aim'), fixed=v('mass.body');
  const vec=p=>['x','y','z'].map(c=>v(p+c));
  const base=vec('mass.q'), outward=vec('fr.n'), sx=vec('fr.t');
  const contactUp=vec('mass.n'), by=vec('mass.r');
  // Balance always uses the moving stance. Missing support leaves
  // a gap. The ordinary layer keeps the fixed origin of the reflex.
  const Q=solo ? vec('motion.q') : base;
  const bx=vec('mass.f');
  if (![...base,...Q,...outward,...sx,...contactUp,...by,...bx,fixed,aim].every(Number.isFinite)) return;
  const cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
  const dot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2];
  const sy=cross(sx,outward);
  if (Math.hypot(...sy)<1e-6) return;
  // Bank uses the instantaneous contact, not the delayed normal above.
  // The two normals can put the same rail on opposite sides of zero.
  let bank=NaN, level;
  if (solo) {
    const deckUp=cross(by,bx), across=cross(bx,contactUp), span=Math.hypot(...across);
    if (span>1e-6) {
      const side=dot(deckUp,across)/span, up=dot(deckUp,contactUp);
      if (Math.hypot(side,up)>1e-6) {
        bank=Math.atan2(side,up);
        level=across.map(x=>x/span);
      }
    }
  }
  let angle=fixed;
  if (solo) {
    const C=vec('motion.c');
    let up=0,right=0;
    for (let j=0;j<3;j++) {
      const d=C[j]-Q[j]; up+=outward[j]*d; right+=sy[j]*d;
    }
    if (!Number.isFinite(up+right) || Math.hypot(up,right)<1e-6) return;
    angle=Math.atan2(right,up);
  }
  return {aim,base,outward,contactUp,by,Q,bx,sy,bank,level,angle};
}

// The Balance shortcut and paired Loop use the stance after shuffle.
// The ordinary layers keep their fixed origin and its frame-rate split.
function drawLean(B, names, v,
  off, now, solo=false, bands) {
  const body=enabled(off,'mass.lean'), rates=enabled(off,'mass.rate');
  if (!body && !rates) return;
  const pose=leanPose(v,solo);
  if (!pose) return;
  const {aim,base,outward,contactUp,by,Q,bx,sy,bank,level,angle}=pose;
  const pt=(h,r)=>Q.map((x,i)=>x+h*outward[i]+r*sy[i]);
  const ray=(angle,h)=>pt(h*Math.cos(angle), h*Math.sin(angle));
  const line=(p,q,c,w)=>B.line(...p,...q,c,w);
  const D=180/Math.PI;
  const gap=Math.atan2(Math.sin(angle-aim),Math.cos(angle-aim));
  if (body) {
    now.at='mass.lean';
    line(Q,pt(2.16,0),PALE,.024);
    const contact=u=>Q.map((x,i)=>x+u*contactUp[i]);
    const rail=w=>Q.map((x,i)=>x+w*by[i]);
    for(let j=0;j<8;j++) line(contact(j*.16),contact(j*.16+.08),WATER,.027);
    line(rail(-.65),rail(.65),WATER,.044);
    B.dot(...rail(.65),PALE,.104);
    // Extend the level line beyond each end of the deck. It lies in the
    // instantaneous contact plane at this tick, through the moving feet.
    if (level) {
      const tick=r=>Q.map((x,i)=>x+r*level[i]);
      for (const sign of [-1,1]) line(tick(.74*sign),tick(.94*sign),PALE,.019);
    }
    const gold=ray(angle,1.96),blue=ray(aim,1.96);
    // Only Balance has the accepted command at this exact input tick.
    // The ordinary fixed layer uses chart rows and shows the reflex gap.
    const accepted=solo ? v('release.requested') : NaN;
    if (Number.isFinite(accepted)) {
      const centre=ray(accepted,1.96);
      const corner=(axis,h)=>centre.map((x,i)=>x+h*axis[i]);
      const points=[corner(outward,.18),corner(sy,.16),corner(outward,-.18),corner(sy,-.16)];
      for (let j=0;j<4;j++) line(points[j],points[(j+1)%4],ASK,.035);
    }
    // The request is a hollow marker, not another measured ray.
    angleBetween(B,bands,Q,blue,gold,ASK,GOT,solo?0:1.38,1.76,1.78);
    line(Q,blue,ASK,.036);
    line(Q,gold,GOT,.036);
    if (solo) {
      // The rider's feet can move along the board, even while pressure
      // stays put. The open circle marks the original centreline station.
      if (Math.hypot(...Q.map((x,i)=>x-base[i]))>.003) {
        line(base,Q,soft(PALE),.014);
        const ring=a=>base.map((x,i)=>x+.057*(Math.cos(a)*bx[i]+Math.sin(a)*by[i]));
        for(let j=0;j<16;j++)line(ring(j*Math.PI/8),ring((j+1)*Math.PI/8),PALE,.012);
      }
    }
    B.dot(...Q,PALE,.04);
    B.dot(...blue,ASK,.108);
    B.dot(...gold,GOT,.076);
    const a=Math.abs(gap*D).toFixed(1);
    // Keep the reading on one side as the gap changes sign. The label
    // placer may still take the other side to avoid a button or hint.
    const reading=value=>{
      const k=Math.round(D*value);
      return Math.abs(k)+'°'+(k>0?' R':k<0?' L':'');
    };
    const label=solo ? 'Lean '+reading(angle)+' · Aim '+reading(aim) :
      +a?a+'° '+(gap>0?'right':'left')+' of aim':'on aim';
    names.push({beside:true,p:ray(aim+gap/2,2.03),ink:'got',to:-1,
      text:label,track:'mass.lean',mark:'frame'});
    if (Number.isFinite(bank)) names.push({beside:true,p:rail(.65),ink:'goes',to:1,
      text:'Bank '+reading(bank),track:'mass.bank',mark:'frame'});
  }

  if (rates && Number.isFinite(v('mass.relative'))) {
    now.at='mass.rate';
    // The same scale on all four bars. The three signed contributions
    // add to the last one. Never clamp an outlier to a little movement.
    const tag=(h,signed,caption,color,ink)=>{
      const change=+(signed*D).toFixed(1);
      const tip=pt(h,.005*D*signed);
      line(pt(h,0),tip,color,.026);
      B.dot(...tip,color,.04);
      names.push({beside:true,p:tip,ink,to:signed<0?-1:1,
        text:caption+' '+(change>0?'+':'')+change+'°/s',track:'mass.rate.'+caption,mark:'frame'});
    };
    const a=v('mass.relative'),f=v('mass.frame'),r=v('mass.aimShift');
    line(pt(1.54,0),pt(2.38,0),soft(PALE),.018);
    tag(2.29,a,'mass',GOT,'got');
    tag(2.07,f,'frame',WATER,'ref');
    tag(1.85,r,'−aim',ASK,'ask');
    tag(1.63,a+f+r,'gap',MORE,'more');
  }
}

// The line through Q and A is not generally under the rider. The plane
// also contains the projected nose t. Drop the perpendicular from C to
// that plane and show the component along t separately at its foot.
function drawAimMotion(B, names, v,
  off, now) {
  const gap = enabled(off,'motion.gap'), split = enabled(off,'motion.split');
  if (!gap && !split) return;
  const offset = v('motion.offset');
  if (!Number.isFinite(offset)) return;
  const axis = prefix => ['x','y','z'].map(a => v(prefix+a));
  const Q = axis('motion.q'), C = axis('motion.c'), A = axis('fr.aim'), t = axis('fr.t');
  if (![...Q,...C,...A,...t].every(Number.isFinite)) return;
  const right = [t[1]*A[2]-t[2]*A[1],t[2]*A[0]-t[0]*A[2],t[0]*A[1]-t[1]*A[0]];
  const move = (p, dir, amount) =>
    p.map((x,i) => x+dir[i]*amount);
  const along = h => move(Q,A,h);
  const line = (a, b, ink, width=.018) =>
    B.line(...a,...b,ink,width);
  const label = (p, text, ink, to) =>
    names.push({beside:true,p,text,ink,to,track:now.at+'.'+ink});
  if (gap) {
    now.at = 'motion.gap';
    const foot = move(C,right,-offset);
    const h = A.reduce((y,x,i) => y+x*(C[i]-Q[i]),0);
    line(Q,along(1.17),soft(ASK));
    B.dot(...Q,PALE,.041);
    line(along(h),foot,PALE,.017);
    for (const sign of [-1,1]) line(along(1.17),move(along(1.17),t,sign*.19),ASK,.018);
    B.dot(...foot,ASK,.04);
    line(foot,C,GOT,.034);
    B.dot(...C,GOT,.058);
    const side = Math.round(Math.abs(offset)*1000) ? offset>0?' right':' left' : '';
    label(C,side ? (100*Math.abs(offset)).toFixed(1)+' cm'+side+' of aim' : 'on aim','got',1);
    label(Q,'leg '+v('motion.leg').toFixed(2)+'× · hull '+v('motion.water').toFixed(2)+'×','ref',-1);
  }
  const rate = v('motion.rate');
  if (split && Number.isFinite(rate)) {
    now.at = 'motion.split';
    // Equal lengths mean equal speeds. Keep the closing sign of t × A
    // for all three bars, including the signed contribution of aim motion.
    const bar = (h, x, title, ink, tone, to) => {
      const start=along(h), tip=move(start,right,.42*x);
      line(start,tip,ink,.032);
      B.dot(...tip,ink,.042);
      const n = +x.toFixed(2);
      label(tip,title+' '+(n>0?'+':'')+n.toFixed(2)+(title==='net'?' m/s':''),tone,to);
    };
    line(along(1.18),along(1.69),PALE,.013);
    bar(1.63,v('motion.stance'),'rider',WATER,'ref',-1);
    bar(1.45,v('motion.plane'),'aim shift',ASK,'ask',1);
    bar(1.27,rate,'net',GOT,'got',-1);
  }
}

// Geometry and numbers come from one recorded solve. Angles and the
// acceleration scale follow the white frame. Pressure follows the deck.
function drawResponse(B, names, v,
  off, now, S, i) {
  const value = key => v('release.' + key);
  const active = key => enabled(off,'release.' + key);
  if (!active('aim') && !active('drive') && !active('feet') && !active('return')) return;
  const vector = prefix => ['x','y','z'].map(a => v(prefix+a));
  const o = vector('release.o'), f = vector('release.f'), r = vector('release.r');
  const n = vector('fr.n'), t = vector('fr.t');
  if (![...o,...f,...r,...n,...t].every(Number.isFinite)) return;
  const b = [t[1]*n[2]-t[2]*n[1],t[2]*n[0]-t[0]*n[2],t[0]*n[1]-t[1]*n[0]];
  const pt = (side, height) =>
    o.map((x,i) => x + side*b[i] + height*n[i]);
  const line = (a, z, ink, width = .023) =>
    B.line(...a,...z,ink,width);
  const note = (p, text, ink, to, key=String(to)) =>
    names.push({beside:true,p,text,ink,to,track:now.at+'.'+key,
      readout:now.at==='release.aim' || now.at==='release.drive'});
  const signed = (x, places = 1) => {
    const num = +x.toFixed(places);
    return (num>0?'+':'')+num.toFixed(places);
  };
  const deg = a => signed(a*180/Math.PI);
  if (active('return') && Number.isFinite(value('even'))) {
    now.at = 'release.return';
    const even = value('even');
    const left = value('left');
    const live = Number.isFinite(left);
    // Draw at today's support in the *current* face frame. Fade the
    // signed up tick briefly so the event remains legible at 0.1×.
    // A fresh thumb or an expired return has no running countdown.
    const tail = Math.round(.38*HZ);
    let j = i;
    while (j>i-tail && !Number.isFinite(S.v(j,'release.lift')) &&
           S.v(j-1,'release.even')===even) j--;
    const up = S.v(j,'release.lift');
    if (Number.isFinite(up) && j>i-tail) {
      const onArc = (a, r) => pt(r*Math.sin(a),r*Math.cos(a));
      const tick = (a, colour, w) =>
        line(onArc(a,1.88),onArc(a,2.12),colour,w);
      const fade = live ? 1 : .65*(1-(i-j)/tail);
      const pale = [...PALE.slice(0,3),fade*.8];
      const mode = even ? 'Even' : 'Usual';
      const u = onArc(up,2);
      tick(up,pale,.027);
      for (let step=1;step<=10;step++)
        line(onArc(up*(step-1)/10,2),onArc(up*step/10,2),pale,.012);
      if (live) {
        const raw = value('raw'), q = onArc(raw,2);
        tick(raw,ASK,.039);
        B.dot(...q,ASK,.065);
        note(u,mode+' · lift '+deg(up)+'°','ref',up<0?-1:1);
        note(q,deg(raw)+'° · '+Math.ceil(left*LIFT*1000)+' ms left','ask',up<0?1:-1);
      } else {
        note(u,mode+' · last lift '+deg(up)+'°','ref',up<0?-1:1);
      }
    }
  }
  if (active('aim') && [value('raw'),value('requested'),value('aim')].every(Number.isFinite)) {
    now.at = 'release.aim';
    const ray = (key, length, ink) => {
      const a = value(key), end = pt(length*Math.sin(a),length*Math.cos(a));
      line(o,end,ink);
      B.dot(...end,ink,.054);
      return end;
    };
    line(o,pt(0,1.78),PALE,.014);
    const raw = ray('raw',1.7,ASK);
    const sent = ray('requested',1.5,GOES);
    const aim = ray('aim',1.26,GOT);
    line(sent,aim,soft(GOES),.014);
    const index = v('law.n'), law = LAWS.find(l=>l.log===index);
    const mode = Number.isFinite(value('one'))
      ? value('one') ? 'steady' : value('smooth') ? 'smooth' : 'stock'
      : law?.name ?? '';
    // Signed encoded line → decoded law input. Both come from this solve,
    // even while the finger is up. Keep small corrections distinct from zero.
    const percent = x => {
      if (x!==0 && Math.abs(x)<.00005) return (x<0?'L':'R')+'<0.01';
      return signed(x*100,x===0 ? 0 : Math.abs(x)<.1 ? 2 : 1);
    };
    const hand = value('line'), u = v('law.a');
    const first = deg(value('raw')), last = deg(value('requested'));
    // The logged rail already includes the switch blend and edge stop.
    // It is in degrees, unlike the raw and passed angles above.
    const rail = v('law.rail'), mid = Number.isFinite(rail) ? signed(rail) : first;
    const angles = mid===first ? (first===last ? first : first+'→'+last)
      : first+'→rail '+mid+(mid===last ? '' : '→'+last);
    if (mid!==first && mid!==last) {
      const a = rail*Math.PI/180, p = pt(1.6*Math.sin(a),1.6*Math.cos(a));
      line(o,p,PALE,.014);
      B.dot(...p,PALE,.04);
    }
    if (law && Number.isFinite(hand) && Number.isFinite(u))
      note(raw,mode+' · cmd '+percent(hand)+'→law '+percent(u)+'% · '+angles+'°','ask',1);
    const state = value('wet') ? 'aim ' : 'dry · aim ';
    const changeRate = Number.isFinite(value('rate')) ? ' · '+deg(value('rate'))+'°/s' : '';
    note(aim,state+deg(value('aim'))+'°'+changeRate,'got',-1);

    // References belong to the request, never the instantaneous travel arrow.
    // shape is odd. Bite and Press blend only in older assisted samples.
    const id = law?.id, parts = [];
    const weight = id==='accel' || id==='curve' || id==='tilt' ? 1
      : id==='bite' || id==='press' ? v('law.helped') : 0;
    if (weight>0 && Number.isFinite(u) && u!==0) {
      const share = weight===1 ? shape(u) : u+weight*(shape(u)-u);
      parts.push('shaped '+percent(share)+'%');
    }
    if (id==='curve' || id==='line') {
      const U = v('law.speed');
      if (Number.isFinite(U))
        parts.push('board U '+U.toFixed(1)+' m/s'+(id==='line' && U<3?' · use 3':''));
    }
    if (id==='line' && u && Number.isFinite(v('law.most')))
      parts.push('rail limit '+signed(u*v('law.most'))+'°');
    if (id==='accel' && Number.isFinite(v('law.holds')))
      parts.push('150 ms hold '+v('law.holds').toFixed(1)+'°');
    if (id==='tilt' && Number.isFinite(v('law.way')))
      parts.push('way off nose '+signed(v('law.way'))+'°');
    if (parts.length) note(raw,parts.join(' · '),'ref',1,'scale');
    if (id==='curve' || id==='accel') {
      const felt=v('fr.feltLoad'), used=v('law.load');
      if (Number.isFinite(used)) {
        const before=Number.isFinite(felt) ? felt.toFixed(2) : '';
        const after=used.toFixed(2);
        const change=before && before!==after ? before+'→' : '';
        note(raw,(before?'100 ms load ':'load used ')+change+after+' g','ref',-1,'load');
      }
    }
  }
  if (active('drive')) {
    now.at = 'release.drive';
    const a = value('spring'), d = value('damping'), end = value('applied');
    const scale = 1/32, limit = value('limit');
    const bar = (h, x, ink) => {
      const p=pt(scale*x,h);
      line(pt(0,h),p,ink,.032);
      B.dot(...p,ink,.042);
      return p;
    };
    line(pt(0,1.67),pt(0,2.15),PALE,.016);
    const pull = bar(2.1,a,ASK);
    bar(1.99,d,WATER);
    bar(1.88,a+d,GOES);
    const applied = bar(1.77,end,GOT);
    for (const x of [-limit,limit]) line(pt(x*scale,1.71),pt(x*scale,1.93),LESS,.016);
    // The peak belongs to an earlier solve. Draw only the lost segment
    // against the same signed scale. Never extend the current bars with it.
    if (value('ago')>0) {
      const from=pt(scale*value('peak'),1.61), to=pt(scale*value('cut'),1.61);
      line(from,to,LESS,.032);
      B.dot(...to,LESS,.037);
      note(to,value('ago').toFixed(1)+' ms ago · '+signed(value('peak'),2)+' → '+signed(value('cut'),2),'less',1,'earlier');
    }
    const limited = Math.abs(a+d-end)>.00001;
    if (limited) line(pt(scale*(a+d),1.88),applied,LESS);
    note(pull,value('frequency').toFixed(2)+'/s · pull '+signed(a)+' · damp '+signed(d),'ask',-1);
    note(applied,signed(a+d)+' → '+signed(end)+' rad/s² · ±'+limit.toFixed(1),limited?'less':'got',1);
  }
  if (active('feet') && Number.isFinite(value('one'))) {
    now.at = 'release.feet';
    const station = v('along.got')/100, lo = v('across.lo'), hi = v('across.hi');
    const x = v('across.ask'), z = v('across.got'), cut = Math.min(hi,Math.max(lo,x));
    const pos = cm => o.map((a,i) => a + f[i]*station + r[i]*cm/100);
    const deck = (cm, ink, size) => B.dot(...pos(cm),ink,size);
    if (![station,lo,hi,x,z].every(Number.isFinite)) return;
    line(pos(lo),pos(hi),PALE);
    deck(lo,PALE,.03); deck(hi,PALE,.03);
    if (cut!==x) line(pos(x),pos(cut),LESS,.035);
    line(pos(cut),pos(z),GOES);
    deck(x,ASK,.04); deck(cut,GOES,.033); deck(z,GOT,.052);
    const shift = v('fr.legSolved')>0 ? 'press ' : 'unloaded ';
    note(pos(z),shift+signed(x)+' → '+signed(cut)+' → '+signed(z)+' cm','got',1);
    const ask = v('hip.ask'), got = v('hip.got');
    const bar = (y, amount, ink) => {
      const p = pt(amount/160,y);
      line(pt(0,y),p,ink,.032);
      B.dot(...p,ink,.04);
    };
    bar(.69,ask,ASK);bar(.58,got,GOT);
    for (const x of [-90,90]) line(pt(x/160,.52),pt(x/160,.75),LESS,.015);
    const weight = Math.max(0,Math.min(1,v('fr.hipWeight')));
    note(pt(0,.64),'hip '+signed(ask,0)+' → '+signed(got,0)+' Nm · ×'+weight.toFixed(2),'got',-1);
  }
}
export function showScope(d, S, t, pose, height, set = 'ride', hidden = () => false, off = NOTHING) {
  handView.delete(d);
  live.delete(d);
  const view = fallView(S);
  if (view) {
    // Live falls have no plot canvas. In a pause, film or replay this call
    // owns the clock instead. Never reuse the last live sample after a seek.
    view.draw = (frame, loss) => {
      if (frame || loss) live.add(d);
      else live.delete(d);
      showFall(d, frame, off, loss, set);
    };
    const body = view.body();
    if ((body && t >= body.from) || pose.mode === 'fallen' || pose.mode === 'swim') {
      d.clear(NAME);
      const frame = body?.marks(t);
      // Replays resample the board and rider at display rate. Reject a
      // different rider or an unrelated film even if its clock overlaps.
      // The exact separation sample can precede the first effort mark.
      const loss = balanceAt(body,t);
      const com = frame?.com ?? (loss && body && Math.abs(t-body.from)<1e-6 ? body.saw.com : null);
      const same = com && pose.mode === 'fallen' && pose.rider?.com &&
        Math.hypot(...com.map((v,i)=>v-pose.rider.com[i])) < 0.25;
      return showFall(d, same && frame ? frame : null, off, same ? loss : undefined, set);
    }
  } else if (pose.mode === 'fallen' || pose.mode === 'swim') {
    // A different recording can use the same renderer without this body.
    d.clear(NAME);
    d.clear(FALL);
    return null;
  }
  d.clear(FALL);
  const feet = set === 'feet';
  const i=S.at(t), v=id=>S.v(i,id);
  const focus=i>=0 && set==='scene' && pose.mode==='stand' && Number.isFinite(v('mass.active'));
  const balance=i>=0 && set==='scene' && pose.mode==='stand' && enabled(off,'mass.focus')
    ? S.balanceAt(t) : undefined;
  // A missing tap during fill or the first unsupported tick is a gap.
  // Keep solo mode across that gap without displaying the regular layers.
  const balanceOnly=balance && (focus || Number.isFinite(balance('mass.active')));
  const rollOnly=focus && enabled(off,'mass.rollFocus');
  const shoulderOnly=focus && !balanceOnly && !rollOnly && enabled(off,'twist.only') && Number.isFinite(v('turn.target'));
  const pumpOnly=i>=0 && set==='scene' && pose.mode==='stand' && !balanceOnly && !rollOnly &&
    enabled(off,'pump.only') && Number.isFinite(v('leg.length'));
  const solo=balanceOnly || rollOnly || shoulderOnly || pumpOnly;
  // The two rays can be behind the rider over their entire length.
  // Restore the usual visibility for every other view on this same batch.
  const raw=d.batch(NAME,{scale:1,width:0.05,through:solo ? .94 : .5,min:1.55,max:6,casing:.55,fine:true,top:5}).reset();
  const bands=off.has('+angle.bands') ? raw : undefined;
  const names=[], now={at:''}, B=off.size && !solo ? gate(raw,names,off,now) : raw;
  if(i<0)return null;
  if(solo){
    if (balance && balanceOnly) drawLean(raw,names,balance,BODY_ONLY,now,true,bands);
    else if(rollOnly) drawBoardRoll(raw,names,v,ROLL_ONLY,now);
    else if (pumpOnly) {
      if (enabled(off,'pump.inputOnly') && Number.isFinite(v('stroke.y'))) drawPumpPad(raw,names,v,now);
      else if(enabled(off,'pump.loadOnly')) drawPumpLoad(raw,names,v,now);
      else drawPumpLeg(raw,names,v,now);
    }
    else if(enabled(off,'twist.inputOnly') && Number.isFinite(v('thumbTurn.x'))) drawThumbTurn(raw,names,v,now);
    else if(enabled(off,'twist.boardOnly')) drawCouple(raw,names,v,now);
    else drawTwist(raw,names,v,now);
    if(shoulderOnly || pumpOnly)for(const q of names)q.readout=true;
    return names;
  }
  if (Number.isFinite(v('veer.on'))) {
    proneMarks(B, v, pose, names, now);
    if (!Number.isFinite(v('lean.got'))) return names;
  }
  // A current can cancel ground travel without cancelling flow.
  if (pose.mode === 'stand' && (enabled(off,COURSE) || enabled(off,DRIFT)) && courseView(set) && Number.isFinite(v('law.n')) &&
      Number.isFinite(v('law.got')) && !Number.isFinite(v('fr.onFeet'))) {
    if (enabled(off,COURSE)) {
      now.at = COURSE;
      drawCourse(B,names,S,i,pose.board.p,bands);
    }
    if (enabled(off,DRIFT)) {
      now.at = DRIFT;
      drawDrift(B,names,v,pose.board.p,bands);
    }
  }
  if (responseView(set) && pose.mode==='stand') {
    drawLean(B,names,v,off,now,false,bands);
    drawBoardRoll(B,names,v,off,now);
    if (Number.isFinite(v('leg.length'))) {
      if (enabled(off,'pump.pad')) drawPumpPad(B,names,v,now);
      if (enabled(off,'pump.leg')) drawPumpLeg(B,names,v,now);
      if (enabled(off,'pump.load')) drawPumpLoad(B,names,v,now);
    }
    if (Number.isFinite(v('turn.target'))) {
      if (enabled(off,'twist.pad')) drawThumbTurn(B,names,v,now);
      if (enabled(off,'twist.solve')) drawTwist(B,names,v,now);
      if (enabled(off,'twist.couple')) drawCouple(B,names,v,now);
    }
  }
  if (responseView(set) && Number.isFinite(v('release.frequency'))) {
    drawResponse(B,names,v,off,now,S,i);
    if (Number.isFinite(v('release.one'))) drawAimMotion(B,names,v,off,now);
    if (S.previous && enabled(off,'loop.pass') && pose.mode==='stand') {
      now.at='loop.pass';
      drawPass(B,names,S,i);
    }
  }
  const paired=pose.mode==='stand' && courseView(set) && enabled(off,'mass.axes') &&
    Number.isFinite(v('mass.active')) && Number.isFinite(v('law.got')) &&
    drawAxes(B,names,v,off,now,bands);
  // Only the following marks need a horizontal ground track. A later
  // layer may have changed now.at even though earlier labels are valid.
  const vx = v('vx'), vz = v('vz'), speed = Math.hypot(vx, vz);
  if (!(speed > 1) || !Number.isFinite(v('lean.got'))) return names.length ? names : null;
  const rx = -vz / speed, rz = vx / speed; /* to the right of his path */ const ask = v('turn.ask'), got = v('turn.got'), put = (x, y, z) => { const o = turn(pose.board.q, [x, y, z]); return o.map((q, j) => q + pose.board.p[j]); }, foot = put(v('footX') - v('orgX') + v('along.got') / 100, v('deck'), v('across.got') / 100);
  // Keep the recorded columns in their original order. Positive height is outward (−s_z).
  // tip measures the angle from outward toward s_y, about s_x.
  const [outward,sx,P3,S3]=['n','t','P','S'].map(k=>[v('fr.'+k+'x'),v('fr.'+k+'y'),v('fr.'+k+'z')]);
  const sy=[sx[1]*outward[2]-sx[2]*outward[1],sx[2]*outward[0]-sx[0]*outward[2],sx[0]*outward[1]-sx[1]*outward[0]];
  const spot3 = (forward, right, height) =>
    foot.map((q, j) => q + sx[j] * forward + sy[j] * right + outward[j] * height);
  const tip = (deg, r) => spot3(0, Math.sin(deg / 57.29578) * r, Math.cos(deg / 57.29578) * r), fr = lay(outward, sx), own = lay(outward, swing(fr, v('law.way') / 57.29578)) /* the same about his way against the wave */;
  const f = turn(pose.board.q, [1, 0, 0]), n = Math.hypot(f[0], f[2]) || 1, lx = -f[2] / n, lz = f[0] / n, flat = v('flat'), plumb = (a, r) => { const s = Math.sin(a / 57.29578) * r, h = Math.cos(a / 57.29578) * r; return [foot[0] + lx * s, foot[1] + h, foot[2] + lz * s]; }, up = (a, r) => flat === flat && outward[0] === outward[0] ? tip(a - flat, r) /* on his feet every lean is the lean of the water and an angle to it about his nose: drawn so it is where his body is, on steep water too */ : plumb(a, r);
  // The set Ride: only what the law he rides works with, by its own list. Everything below that is the same for all of them
  if (pose.mode === 'stand' && !off.has('act.hand') && !feet && set !== 'board' && set !== 'fly') {
    const target = pose.rider?.touch, ask = v('hand.raw'), filtered = v('hand.on');
    const label = (p, text, ink) => {
      now.at = 'act.hand';
      names.push({ p, text, ink, to: 1 });
    };
    if (ask > 0 || filtered > 0.02) label(pose.rider.com,
      `hand ${Math.round(100 * ask)}% → ${Math.round(100 * filtered)}% · model ${Math.round(1000 * v('hand.wet'))} mm`, 'ask');
    handView.set(d, (time, hands, wet) => {
      if (time !== t) return;
      handView.delete(d);
      const dist = (a, b) => Math.hypot(...a.map((x, j) => x - b[j]));
      const nearest = target && (dist(hands[0].tip, target) <= dist(hands[1].tip, target) ? 0 : 1);
      for (const [i, h] of hands.entries()) {
        const c = wet[i];
        if (!c && i !== nearest) continue;
        const line = (a, b, color, width = 0.018) => raw.line(...a, ...b, color, width);
        line(h.shoulder, h.goal, ASK); line(h.goal, h.wrist, LESS);
        const arm = [h.shoulder, h.elbow, h.wrist, h.knuckle, h.bend, h.tip];
        for (let j = 1; j < arm.length; j++) line(arm[j - 1], arm[j], GOT);
        if (target && i === nearest) {
          raw.dot(...target, ASK, 0.06); line(h.tip, target, LESS);
          label(h.tip, `tip to target ${Math.round(100 * dist(h.tip, target))} cm`, 'less');
        }
        if (!c) continue;
        for (const [a, b] of c.spans) line(a, b, WATER, 0.045);
        const { p, v, u } = c;
        if (v) {
          // From one origin, water and hand. Joining their heads gives slip.
          const flow = u.map(x => x * 0.08), motion = v.map((x, j) => (x + u[j]) * 0.08);
          if (Math.hypot(...flow) > 1e-6) raw.arrow(...p, ...flow, WATER);
          if (Math.hypot(...motion) > 1e-6) raw.arrow(...p, ...motion, GOT);
          if (Math.hypot(...v) > 1e-6) raw.arrow(...p.map((x, j) => x + flow[j]), ...v.map(x => 0.08 * x), LESS);
        }
        label(p, `wet ${i ? 'L' : 'R'} ${Math.round(1000 * c.deep)} mm · ${Math.round(1000 * c.seconds)} ms · slip ${v ? Math.hypot(...v).toFixed(1) + ' m/s' : '—'}`, 'ref');
      }
    });
  }
  const seen = id => off.has(id) ? 0 : v(id); /* what is hidden takes no room from the names of the others */
  if (pose.mode === 'stand' && set !== 'fly' && set !== 'chain') pressureView(B, names, now, v, put, feet);
  const law = LAWS.find(l => l.log === v('law.n')); if (law && v('law.got') === v('law.got') /* on the rope he has a law and it does not run */ && set !== 'feet' && set !== 'fly') { const board = set === 'board', bend = (deg, c, wide, dash, lift = 0) => { let h = 0, x = 0, y = 0, p = spot3(0, 0, 0.2 + lift); const way = [p], N = 15, d = v('law.circle') / N, SMALL = v('law.circle') / BEND; for (let q = 0; q < N; q++) { h += deg * d / 57.29578; const e = spot3(x += Math.cos(h) * d / SMALL, y += Math.sin(h) * d / SMALL, 0.2 + lift); if (c && (!dash || q % 2)) B.line(...p, ...e, c, wide); way.push(p = e); } return way; };
    let j = i; while (j > S.from && i - j < 600 && !(Math.abs(S.v(j, 'law.a')) > 0)) j--; const s = Math.sign(S.v(j, 'law.a')) || 1 /* without a thumb the side of the last one: by the sign of what he has, all of it turned over twice a second on a rough face */;
    // Locate the diagram on the displayed board, like the feet view.
    // The values themselves use the solve at the selected chart row.
    const shift = v('stance.x');
    const stance = law.id==='press' && Number.isFinite(shift)
      ? put(v('footX')-v('orgX')+shift, v('deck'), 0) : foot;
    const reachSpot = (cm, height) =>
      stance.map((x,j)=>x + sy[j]*WIDER*cm/100 + outward[j]*height);
    const K = { reachSpot, bands, hidden:off, B, v, law, s, hold: S.v(j, 'law.hold'), names, foot, up, tip, spot3, lean: (e, r) => { const w = aimOf(own, e / 57.29578); return foot.map((u, i) => u + w[i] * r); }, turnTo: (d, r) => { const w = swing(fr, (d - v('law.head')) / 57.29578); return foot.map((u, i) => u + w[i] * r + fr.n[i] * 0.25); }, onWay: r => foot.map((u, i) => u + own.t[i] * r + fr.n[i] * 0.1), side: [rx, rz], along: [vx / speed, vz / speed], bend, thumb: Math.abs(v('law.a')) > 0, last: (a, b) => apart(S, i, a, b) }; if (!board) { framed(K, P3, S3, now, paired); for (const q of names) q.mark = 'frame'; } now.at = `${law.id}.`; if (!board) for (const m of viewOf(law.id).marks) { const n = names.length; MARKS[m](K); for (let i = n; i < names.length; i++) names[i].mark = m; }
    const mark = viewOf(law.id).marks[0], w = weights(id => shown(ACTS.find(q => `act.${q.id}` === id), law.id, set, v) ? seen(id) : 0) /* what is not of this law takes no room either */, said = few(w), X = board ? null : axis(K, mark); ACTS.forEach((q, j) => { const goes = q.id === 'late'; /* always there, thin, and stronger the further it is from what is asked: so one sees which part of the wait is his and which the body's */ const always = goes || q.id === 'nose'; if (!shown(q, law.id, set, v) || w[j] < 0.03 && !always || off.has(now.at = `act.${q.id}`) || !X && ['holds', 'cap', 'late', 'helped', 'waits'].includes(q.id)) return; const p = ACTING[q.id]({ ...K, ...X, put, mark, a: always ? 0.4 + 0.6 * w[j] : w[j] }), n = v(`act.${q.id}.n`); if (p && w[j] >= 0.03) names.push({ from: foot, p, text: q.id in SAID ? SAID[q.id](n) : q.id === 'holds' || OWN.has(q.id) ? `${q.word} ${q.id === 'holds' && law.id !== 'line' ? inUnit(law, v('law.hold')) : law.id === 'line' ? goes ? `${deg(n)} edge` : deg(n) : inUnit(law, n)}` : q.word, ink: goes ? 'goes' : q.id === 'feels' || q.id === 'slope' ? 'ref' : HELP.has(q.id) ? 'more' : 'less', to: 1, act: q.id, a: w[j] * said[j] * (q.id === 'feels' ? named(n) : 1) }); }); if (!board) return names; }
  // Behind the boat, helped: the place on the wave that the thumb means, on the water beside him. The further he is from it the stronger it is drawn, and the harder he leans for it (pocket.js)
  now.at = 'place'; const px = v('place.x'), pz = v('place.z'); if (v('rope') === 2 && px === px && pz === pz && !feet && set !== 'board' && set !== 'fly') { const far = Math.hypot(px, pz), k = Math.min(1, NEAR_PLACE / (far || 1)), x = pose.board.p[0] + px * k, z = pose.board.p[2] + pz * k, y = height(x, z) + 0.12, u = Math.min(1, far / 0.8), a = 0.3 + 0.7 * u * u * (3 - 2 * u); if (Number.isFinite(y)) { let was = [pose.board.p[0], height(pose.board.p[0], pose.board.p[2]) + 0.12, pose.board.p[2]]; for (let q = 1; q <= 6; q++) { const X = pose.board.p[0] + px * k * q / 6, Z = pose.board.p[2] + pz * k * q / 6, e = [X, height(X, Z) + 0.12, Z]; B.line(...was, ...e, fade(ASK, a), 0.03 + 0.05 * a); was = e; } B.dot(x, y, z, fade(ASK, a), 0.22 + 0.16 * a); names.push({ from: foot, p: [x, y, z], text: `makes for here ${num(far, ' m', 1)}`, ink: 'ask', to: 1 }); } }
  const pole = (a, c, wide, text, ink, as, dash) => { if (a !== a) return; const L = POLE; if (dash) for (let q = 0; q < 9; q++) { const r = q / 9 * L; B.line(...up(a, r), ...up(a, r + L / 15), r < BODY - 0.1 ? soft(c) : c, wide); } else { B.line(...up(a, 0), ...up(a, BODY), soft(c), wide * 0.6); B.line(...up(a, BODY), ...up(a, L), c, wide); } names.push({ p: up(a, L), as: up(as, L), text, ink }); };
  now.at = 'lean.'; const [asG, asA] = apart(S, i, 'lean.got', 'lean.ask'), [asW] = apart(S, i, 'lean.ref'); pole(0, PALE, 0.02, 'no turn', '', 0); /* upright: along this one he does not turn, whatever the water does */ pole(v('lean.ref'), WATER, 0.03, 'water', 'ref', asW, true); /* square to the water. Dashed, as in the plot */ pole(v('lean.ask'), ASK, 0.045, 'asked', 'ask', asA); pole(v('lean.goes'), GOES, 0.025, 'goes for', 'goes', v('lean.goes')); /* where he aims his body now: up to here it is the controller that waits, from here on his body */ pole(v('lean.got'), GOT, 0.055, 'got', 'got', asG);
  // At the board: his edge, so how hard rail and fins are pushed across his way: as much of the thin line as he uses of what holds him, the same number as in the plot. At the bar across its end he slips
  now.at = 'edge'; const tilt = v('tilt'), used = v('used.got') / 100, most = Math.min(1.2, Math.tan(v('most') / 57.29578)); if (used === used && most === most && tilt === tilt) { const n = Math.hypot(1, tilt), b = [rx / n, tilt / n, rz / n], s = v('lean.got') < v('lean.ref') ? -1 : 1, o = [foot[0], foot[1] + 0.12, foot[2]], e = o.map((q, j) => q + b[j] * s * most * LONG); B.line(...o, ...e, PALE, 0.02); B.line(e[0], e[1] - 0.2, e[2], e[0], e[1] + 0.2, e[2], PALE, 0.035); if (used > 0.03) B.arrow(...o, ...b.map(q => q * s * Math.min(1.3, used) * most * LONG), GOT); names.push({ p: [e[0], e[1] + 0.34, e[2]], text: `edge ${Math.round(used * 100)}%`, ink: 'got', to: 0.001 }); }
  const mid = v('footX') - v('orgX'), high = v('deck') + 0.02, spot = (z, x) => put(mid + x / 100, high, z / 100), tie = (a, b, c, wide) => B.line(...a, ...b, c, wide); /* how far his feet reach on the deck, where they should press and where they do */
  now.at = 'feet'; if (feet && v('across.lo') === v('across.lo')) { const a = v('across.lo'), b = v('across.hi'), e = v('along.lo'), f = v('along.hi'), q = [spot(a, e), spot(b, e), spot(b, f), spot(a, f)]; q.forEach((p, n) => tie(p, q[(n + 1) % 4], PALE, 0.012)); const A = spot(v('across.ask'), v('along.ask')), O = spot(v('across.got'), v('along.got')); B.dot(...A, ASK, 0.12); B.dot(...O, GOT, 0.08); }
  // Curve in Feet. The short connector is the proposed change, never
  // applied here. Signed lengths follow the displayed b, independent of roll.
  if (feet && law?.id === 'curve' && Number.isFinite(v('fr.frameDelta'))) {
    const show = x => String(Math.round(x));
    const bar = (height, metres, colour, width) => {
      const end = spot3(0, metres, height);
      B.line(...spot3(0,0,height), ...end, colour, width);
      B.dot(...end, colour, 0.045);
      return end;
    };
    now.at = 'fr.moving';
    const estimate = v('fr.leanRate') - v('fr.targetRate'), delta = v('fr.frameDelta');
    const seen = v('fr.seenRate'), used = v('fr.balanceRate');
    bar(2.12,estimate/100,GOES,0.024);
    const b = bar(2.02,(estimate+delta)/100,WATER,0.024);
    B.line(...spot3(0,estimate/100,2.02),...b,LESS,0.034);
    bar(1.92,seen/100,GOT,0.036);
    bar(1.82,used/100,MORE,0.024);
    names.push({beside:true,p:spot3(0,0,2.12), text:`estimate ${show(estimate)} · frame ${delta>0?'+':''}${show(delta)} → ${show(estimate+delta)} °/s`, ink:'goes', to:1});
    names.push({beside:true,p:spot3(0,0,1.82), text:`seen ${show(seen)} · reflex ${show(used)} °/s`, ink:'got', to:-1});
    now.at = 'fr.support';
    const ask = v('hip.ask'), got = v('hip.got'), load = v('fr.hipWeight'), leg = v('fr.legSolved');
    bar(1.32,ask/120,ASK,0.022);
    bar(1.22,got/120,GOT,0.032);
    // trunk() clips to ±90 Nm before bend and load. Mark that range
    // and the one-weight ceiling on its multiplier, never clip the chart.
    for (const m of [-90,90]) B.line(...spot3(0,m/120,1.16), ...spot3(0,m/120,1.38), LESS,0.017);
    const scale = Math.max(0,Math.min(1,load));
    names.push({beside:true,p:spot3(0,0,1.32), text:`hip ${show(ask)} → ${show(got)} Nm · ×${scale.toFixed(2)} load`, ink:'got', to:1});
    bar(1.02,0.5*load,WATER,0.022);
    bar(0.92,0.5*leg,GOT,0.032);
    B.line(...spot3(0,0.5,0.86), ...spot3(0,0.5,1.08), LESS,0.017);
    names.push({beside:true,p:spot3(0,0,0.92), text:`leg ${show(load*100)} → ${show(leg*100)}% BW`, ink:'got', to:-1});
  }
  // Force in Feet. The upper scales run along b from the centre pole.
  // They compare signed readings. The pressure segment lies on the deck.
  if (feet && law?.id === 'accel' && Number.isFinite(v('fr.hipWeight'))) {
    const reading = x => Number.isFinite(x) ? String(Math.round(x)) : '–';
    const bar = (z, amount, ink, width) => {
      if (!Number.isFinite(amount)) return;
      const at = spot3(0, amount, z);
      B.line(...spot3(0, 0, z), ...at, ink, width);
      B.dot(...at, ink, 0.046);
    };
    now.at = 'fr.rates';
    const estimate = v('fr.leanRate') - v('fr.targetRate'), residual = v('fr.balanceRate');
    // Same interval as Curve. Adjacent log rows span several body solves
    // and may even straddle a loss of contact or a control change.
    const observed = v('fr.seenRate');
    bar(2.08, estimate/100, GOES, 0.022);
    bar(2.00, observed/100, GOT, 0.04);
    bar(1.92, residual/100, MORE, 0.024);
    names.push({beside:true,p:spot3(0,0,2.08), text:`rate ${reading(estimate)} est · ${reading(observed)} seen · ${reading(residual)} used °/s`, ink:'goes', to:1});
    now.at = 'fr.hipRate';
    const asked = v('hip.ask'), actual = v('hip.got'), term = v('fr.rateHip');
    bar(1.18, asked/120, ASK, 0.022);
    bar(1.10, actual/120, GOT, 0.04);
    bar(1.02, term/120, MORE, 0.024);
    const weight = v('fr.hipWeight'), load = Math.max(0,Math.min(1,weight));
    const limited = load === weight ? '' : ` → ×${load}`;
    names.push({beside:true,p:spot3(0,0,1.1), text:`hip ${reading(asked)} → ${reading(actual)} Nm · ${reading(weight*100)}% BW${limited}`, ink:'got', to:-1});
    now.at = 'fr.pressRate';
    const cm = v('fr.ratePress'), to = spot(v('across.ask'),v('along.ask'));
    const from = spot(v('across.ask')-cm,v('along.ask'));
    tie(from,to,MORE,0.024);
    B.dot(...from,MORE,0.045);
    names.push({beside:true,p:to,from,text:`from rate ${cm.toFixed(1)} cm · ${reading(term)} Nm`,ink:'more',to:1});
  }
  // Where he will be if it stays like this: as asked, and as it is, with a mark at each second. A steady turn is a circle
  const way = (a, c, ink) => { const w = a / 57.29578, h0 = Math.atan2(vz, vx); let x = pose.board.p[0] + f[0] * 1.2, z = pose.board.p[2] + f[2] * 1.2, y = height(x, z) + 0.1; for (let k = 1; k <= DOTS; k++) { const h = h0 + w * SOON * (k - 0.5) / DOTS, x1 = x + Math.cos(h) * speed * SOON / DOTS, z1 = z + Math.sin(h) * speed * SOON / DOTS, y1 = height(x1, z1) + 0.1; if (hidden(x1, y1, z1)) break; if (Number.isFinite(y + y1)) { B.line(x, y, z, x1, y1, z1, [c[0], c[1], c[2], 1 - 0.7 * k / DOTS], 0.045); if (k % (DOTS / SOON) === 0) { B.dot(x1, y1, z1, c, 0.3); if (ink) names.push({ p: [x1, y1, z1], text: `${k * SOON / DOTS} s`, ink, to: 1 }); } } x = x1; y = y1; z = z1; } };
  // On a foil: how deep it runs, as the water on the mast, and how deep he wants it. And the pull of the wing, at his chest, 1 m for 100 N
  now.at = 'depth'; const fx = v('foil.x'), fy = v('foil.y'), under = v('depth.got'), want = v('depth.ask'); if (fx === fx && set !== 'board') { const mark = (d, c, wide, z) => { B.line(...put(fx, fy + d, -0.3), ...put(fx, fy + d, 0.3), c, wide); return put(fx, fy + d, z); }; B.line(...put(fx, fy, 0), ...put(fx, 0, 0), PALE, 0.015); if (want === want) names.push({ from: foot, p: mark(want, ASK, 0.045, -0.3), text: `foil asked ${num(100 * want, ' cm')}`, ink: 'ask', to: -1 }); if (under === under) names.push({ from: foot, p: mark(under, GOT, 0.055, 0.3), text: `under ${num(100 * under, ' cm')}`, ink: 'got', to: 1 });
    const F = [v('wing.x') / 100, v('wing.y') / 100, v('wing.z') / 100], pull = Math.hypot(...F); now.at = 'wing'; if (pull > 0.05) { const o = up(v('lean.got'), 1.35); B.arrow(...o, ...F, GOT); names.push({ from: o, p: o.map((q, j) => q + F[j]), text: `wing pulls ${num(100 * pull, ' N')}`, ink: 'got', to: 1 }); }
    const w = weights(seen), said = few(w); ACTS.forEach((q, j) => { if (!q.foil || w[j] < 0.03) return; now.at = `act.${q.id}`; const a = w[j], n = v(`act.${q.id}.n`), c = fade(HELP.has(q.id) ? MORE : LESS, a); let p; if (q.id === 'pumps') { const o = up(v('lean.got'), 0.2); p = up(v('lean.got'), 0.9); B.line(...o, ...p, c, 0.05); B.arrow(...o, ...p.map((u, k) => u - o[k]), c); B.arrow(...p, ...p.map((u, k) => o[k] - u), c); } else if (q.id === 'beats') { const W = pose.wing; if (!W) return; /* across his wing, both ways: that is how it is swung */ const o = W.p, u = turn(W.q, [0, 0.4 + 0.6 * a, 0]); B.arrow(...o, ...u, c); B.arrow(...o, ...u.map(k => -k), c); p = o.map((q, k) => q + u[k]); } else if (q.id === 'lets') { const W = pose.wing; if (!W) return; /* his wing from above: where it would stand, where he lets it stand, and between them how far. It swings about its middle, away from him */ const o = W.p, tail = turn(W.q, [-1.3, 0, 0]), off = turn(W.q, [0, 1.3, 0]), at = g => { const r = g / 57.29578; return o.map((u, k) => u + tail[k] * Math.cos(r) - off[k] * Math.sin(r)); }, N = 6; B.line(...o, ...at(0), c, 0.05 + 0.07 * a); B.line(...o, ...at(n), c, 0.05); for (let k = 0; k < N; k++) B.line(...at(n * k / N), ...at(n * (k + 1) / N), c, 0.05 + 0.07 * a); p = at(n / 2); } else if (q.id === 'gives') { const y = v('deck') + 0.06, x = v('footX') - v('orgX'); const o = put(x, y, 0), far = 1.4 * Math.tanh(n / 1.5); p = put(x, y, far); B.line(...o, ...p, c, 0.05); B.arrow(...o, ...p.map((u, k) => u - o[k]), c); } /* the way the water runs across the board, and how fast */ else { const x = q.id === 'stalls' ? 0 : 0.12; for (const z of [-0.45, 0.45]) B.line(...put(fx + x, fy, 0), ...put(fx + x, fy, z), c, 0.03 + 0.08 * a); p = put(fx + x, fy, q.id === 'stalls' ? -0.45 : 0.45); } names.push({ from: foot, p, text: q.id === 'pumps' || q.id === 'beats' ? q.word : q.id === 'gives' ? `${q.word} ${Math.abs(n).toFixed(1)} m/s` : `${q.word} ${Math.round(n)}${q.id === 'lets' ? '\u00b0' : '%'}`, ink: HELP.has(q.id) ? 'more' : 'less', to: 1, act: q.id, a: a * said[j] }); }); }
  now.at = 'way'; if (ask === ask) way(ask, ASK); way(got, GOT, 'got'); return names;
}
