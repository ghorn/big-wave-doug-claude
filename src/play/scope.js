// The controls at work: what is asked and what comes of it, all the way from the thumb to the path of the board. This part keeps the numbers; it only looks on, the ride is the same to the last bit with it and without (tests/play/scope.test.mjs). What there is to see: signals.js. The drawing: scopeview.js.
//   const S = new Scope(); game.watch = S          from now on each step of the ride is written down; game.watch = null: off, and nothing is left in the ride
//   S.at(t) => row or -1; S.v(row, 'lean.got')     NaN where there was nothing to say. t: seconds of the sea, as game.t
//   S.whole(game)                                  is there a row for all of this ride so far?
//   const job = S.fill(game, make)                 when it was switched on late, or for a ride that is over: rides it again from its log, in another game made by make(), one step for each next(). Rides are deterministic, so that gives the same numbers
//   S.csv(a, b)                                    the rows as a table
// The rows go by the count of steps, not by the clock: whoever goes back in the ride and rides on writes over what is not true any more.
import { Shoulder, ShoulderStops } from './shoulder.js';
import { legBefore, legAfter } from './legsolve.js';
import { rollKeys, sampleRollBudget, ReachTrace } from './rollbudget.js';
import { SIGNALS, INDEX, leanKeys, motionKeys, leanOf, runsFree, centreError, G } from './signals.js'; import { ACTS, FADE } from './acts.js'; import { FIELDS, STEP, SCOPE_STEPS } from './game.js'; import { returnOf } from '../input/asks.js'; import { meantBy } from './ropeline.js'; import { meantBy as meantBehind, pocketOf } from './pocket.js';
import { courseKeys, travelKeys, sampleTravel } from './watercourse.js';
import { frame } from './parts.js';
export const EACH = SCOPE_STEPS, HZ = 1 / (EACH * STEP); const N = SIGNALS.length, PART = 512; // steps to a row; rows a second; rows in one piece of the store, made when it is needed
const COUNT = 8;
const dot3 = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Lateral inclination at Q, the fixed centreline point on the deck. The
// pressure point and shuffling stance move under the rider. Using either
// would turn a foot correction into fictitious mass motion.
export class FixedLean {
  ride;
  step = -1;
  law = '';
  valid = 0;
  data = new Float64Array(leanKeys.length);
  past = new Float64Array(COUNT*5);

  clear() { this.ride=undefined; this.valid=0; this.step=-1; return undefined; }

  current(k) { return k===this.ride && k.n===this.step; }

  record(k, aligned, law) {
    const F=k.frame, { sense:s }=F;
    if (!aligned || k.mode!=='stand' || k.kind!=='surf' || k.foil || k.tow ||
        k.gear.straps || k.gear.lies || k.lost || k.dry || !(k.hull.wetted>0 && s.ready))
      return this.clear();
    // The preceding load is paired with its own normal. The final load
    // of the interval is checked by read(), after the current solve.
    if (k!==this.ride || k.n!==this.step+1 || law!==this.law || !s.valid ||
        !(k.lastN>0 && dot3(s.raw,s.normal)>0)) this.valid=0;
    this.ride=k;
    this.step=k.n;
    this.law=law;
    const row=this.data, past=this.past, at=k.n%COUNT*5;
    // Solver columns store b_x, −b_z, b_y. The contact and followed
    // outward directions can differ even when the board is level.
    const x=k.footX(), R=k.R, sy=F.b, outward=F.n, contactUp=s.contact.n;
    let right=0, up=0, oldRight=0, oldUp=0;
    for (let j=0;j<3;j++) {
      const bx=R[3*j], deckUp=R[3*j+1], by=R[3*j+2];
      row[j]=k.X[j]+x*bx+k.deck*deckUp;
      // Deck right is a body axis. Rebuilding it from a bank angle in
      // the face plane loses its fore-aft component when pitched.
      row[8+j]=by;
      row[11+j]=contactUp[j];
      row[14+j]=bx;
      const d=k.Xr[j]-row[j];
      right+=d*sy[j];
      up+=d*outward[j];
      oldRight+=past[at+j]*sy[j];
      oldUp+=past[at+j]*outward[j];
      past[at+j]=d;
    }
    if (!(Math.hypot(up,right)>1e-6 && Number.isFinite(k.edgeF)))
      return this.clear();
    row[3]=Math.atan2(right,up);
    row[4]=k.edgeF;
    // Resolve the opening mass vector in the closing plane. This splits
    // the observed change of error into motion relative to Q, rotation of
    // the followed surface frame, and motion of aim in that frame. No causal attribution.
    if (this.valid>=COUNT && Math.hypot(oldUp,oldRight)>1e-6) {
      const fixed=Math.atan2(oldRight,oldUp);
      const scale=1/(COUNT*k.h);
      row[5]=shortArc(row[3]-fixed)*scale;
      row[6]=shortArc(fixed-past[at+3])*scale;
      row[7]=shortArc(past[at+4]-row[4])*scale;
    } else row[5]=row[6]=row[7]=NaN;
    past[at+3]=row[3];
    past[at+4]=row[4];
    this.valid=Math.min(COUNT,this.valid+1);
  }

  read(k) {
    if (k!==this.ride || k.n!==this.step+1 || k.mode!=='stand' ||
        k.lost || k.dry || !(k.hull.wetted>0 && k.lastN>0 && dot3(k.pushed,k.frame.sense.contact.n)>0))
      return this.clear();
    return this.data;
  }
}
const shortArc=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Measure where the rider is relative to his aimed plane, without feeding
// the result back. Keep eight consecutive 480 Hz intervals, even on steps
// that will not get a row. State is local to this observer, never the ride.
export class AimMotion {
  law = '';
  last;
  step = -1;
  valid = 0;
  history = new Float64Array(COUNT * 4);
  sample = new Float64Array(motionKeys.length);

  clear() { this.last = undefined; this.valid = 0; this.step = -1; }

  // Feet tap after shuffle. The stance Q belongs to legs(), and the mass
  // centre C is independent of both the animated hips and pressure point.
  record(k, aligned, law) {
    const {frame:F,R} = k, s = F.sense, A = F.aim, sx = F.t;
    if (!aligned || k.kind !== 'surf' || k.mode !== 'stand' || k.tow || k.foil || k.gear.straps ||
        k.dry || !(k.hull.wetted > 0) || !s.ready) return this.clear();
    // At this point the push and leg load are from the previous solve.
    // Test them in its own basis. Never differentiate across a missed solve.
    if (k !== this.last || k.n !== this.step+1 || law !== this.law || !s.valid ||
        !(k.lastN > 0 && dot3(s.raw,s.normal) > 0)) this.valid = 0;
    this.step = k.n;
    this.last = k;
    this.law = law;
    const past = this.history, at = k.n%COUNT * 4, row = this.sample;
    const x = k.footX()+k.shift;
    let offset = 0, motion = 0;
    for (let i=0; i<3; i++) {
      const a=(i+1)%3, b=(i+2)%3;
      const right = sx[a]*A[b]-sx[b]*A[a];
      row[i] = k.Xr[i];
      row[3+i] = k.X[i] + R[3*i]*x + R[3*i+1]*k.deck;
      const d = row[i]-row[3+i];
      offset += d*right;
      motion += (d-past[at+i])*right;
      past[at+i] = d;
    }
    // Exact split with the closing direction. Rotation of the board is
    // included in the stance term. A changing aim can move the plane too.
    const dt = COUNT*k.h;
    row[6] = offset;
    row[7] = this.valid >= COUNT ? (offset-past[at+3])/dt : NaN;
    row[8] = this.valid >= COUNT ? motion/dt : NaN;
    row[9] = row[7]-row[8];
    past[at+3] = offset;
    this.valid = Math.min(COUNT, this.valid+1);
  }

  read(k) {
    if (this.last !== k || k.mode !== 'stand' || k.n !== this.step+1) {
      this.clear();
      return;
    }
    const wet = dot3(k.pushed,k.frame.sense.contact.n);
    if (!(wet > 0 && k.lastN > 0)) {
      this.clear();
      return;
    }
    this.sample[10] = k.lastN/(k.mr*G);
    this.sample[11] = wet;
    return this.sample;
  }
}

// A real previous pass, never a predicted thumb lift. Preserve the input at
// 120 Hz and only the measurements we draw at 60 Hz. Row i describes the
// solve just completed. The corresponding input is at tick i*EACH - 1.
// Share the exact Balance sample. After a rewind the rider and the
// supporting feet in the earlier pass can be on a different face.
const halfKeys = ['law.n', ...leanKeys.map(k=>'mass.'+k),
  ...motionKeys.slice(0,6).map(k=>'motion.'+k),
  'fr.nx','fr.ny','fr.nz','fr.tx','fr.ty','fr.tz','release.requested'];
const passKeys = [...halfKeys,'release.ox','release.oy','release.oz','release.wet',
  'release.line','release.raw','across.got','fr.legSolved',
  ...courseKeys.map(k => 'fr.course.'+k)];
const width = FIELDS.length;
const sameInput = (a,b) => a===b || Number.isNaN(a) && Number.isNaN(b);
const FORE = FIELDS.indexOf('fore'), SETUP = FIELDS.indexOf('asks');
export class PreviousPass {
  data;
  log;
  first;
  through;
  firstChange = { turn:Infinity, twist:Infinity, weight:Infinity, crouch:Infinity, setup:Infinity, other:Infinity };
  start;
  end;
  number;
  ending;
  airborne;
  currentWeight;
  constructor(S, game, start, end,
    number, ending) {
    this.start=start; this.end=end; this.number=number; this.ending=ending;
    this.airborne = game.body?.flight && game.plan
      ? Math.round((game.body.from-game.plan.t)/STEP) : Infinity;
    this.through = start;
    this.currentWeight = new Float32Array(end-start);
    this.first = Math.floor(start/EACH)+1;
    this.log = game.log.slice(start*width,end*width);
    const rows = Math.floor(end/EACH)-this.first+1;
    this.data = new Float32Array(rows*passKeys.length);
    for (let j=0;j<rows;j++) for (let k=0;k<passKeys.length;k++)
      this.data[j*passKeys.length+k] = S.v(this.first+j,passKeys[k]);
  }
  v(i,id) {
    const k=passKeys.indexOf(id);
    if (i<this.first || i*EACH>this.end || k<0) return NaN;
    return this.data[(i-this.first)*passKeys.length+k];
  }
  // A player may alter forward weight in the same tick as steering.
  // Preserve the first difference along *each* axis, including a transient
  // within one chart interval. Never inspect the unplayed tail of game.log.
  observe(game) {
    const last=Math.min(this.end,game.count);
    for (;this.through<last;this.through++) {
      const a=(this.through-this.start)*width, b=this.through*width;
      this.currentWeight[this.through-this.start]=game.log[b+FORE];
      for (let k=0;k<width;k++) {
        if (sameInput(this.log[a+k],game.log[b+k])) continue;
        const field=FIELDS[k];
        const key=field==='roll'||field==='line'?'turn':k===FORE?'weight':
          field==='twist'?'twist':field==='crouch'?'crouch':field==='asks'?'setup':'other';
        this.firstChange[key] = Math.min(this.firstChange[key],this.through);
      }
    }
  }
  change(i) {
    const {turn,twist,weight,crouch,setup,other}=this.firstChange;
    const tick=Math.min(turn,twist,weight,crouch,setup,other);
    if (i*EACH<=tick) return 'same inputs';
    const kinds=[];
    if (tick===turn) kinds.push('turn');
    if (tick===twist) kinds.push('twist');
    if (tick===weight) kinds.push('weight');
    if (tick===crouch) kinds.push('crouch');
    if (tick===setup) kinds.push('setup');
    if (tick===other) kinds.push('other');
    return 'First · '+kinds.join(' + ')+' '+Math.round((tick-this.start)*STEP*1000)+' ms';
  }
  // A different crouch or setup at entry must not mask the steering
  // fork. Exact input changes are independent of chart frame rate.
  later(i) {
    const {turn,twist,weight,crouch,setup,other}=this.firstChange;
    const first=Math.min(turn,twist,weight,crouch,setup,other);
    const changes=[turn,twist,weight].filter(t=>t>first && t<i*EACH);
    return Array.from(new Set(changes)).sort((a,b)=>a-b).map(t=>{
      const axes=[];
      if (turn===t) axes.push('Steer');
      if (twist===t) axes.push(axes.length?'twist':'Twist');
      if (weight===t) axes.push(axes.length?'fore':'Fore');
      return axes.join(' + ')+' '+Math.round((t-this.start)*STEP*1000)+' ms';
    }).join(' · ');
  }
  fore(i, prior) { const j=i*EACH-this.start-1; return prior?this.log[j*width+FORE]:this.currentWeight[j]; }
  current(i) { return i>=this.first && i*EACH<=this.through; }
}

// A 120 Hz pause or rewind can stop between two 60 Hz chart points.
// Save only the intervening Balance geometry. Reusing the previous full
// row for those taps can report a load which the legs have already lost.
const halfIndex = new Map(halfKeys.map((k,i)=>[k,i]));
const halfWidth = halfKeys.length;
const blank=_id=>NaN;
// The moving aim can hit its acceleration stop and leave it again before
// the next chart sample. Keep the greatest signed cut within that row,
// using the interval's own stop. Age counts completed physics steps.
export class AimStop {
  ride;
  step = -1;
  law = '';
  peak = -1;
  loss = 0;
  row = new Float64Array(3);

  clear() {
    this.ride=undefined;
    this.loss=0;
  }
  record(r, law, a) {
    const total=a.spring+a.damping, cut=Math.abs(total-a.applied);
    if (!Number.isFinite(cut)) { this.clear(); return; }
    if (r!==this.ride || law!==this.law || r.n!==this.step+1) this.clear();
    this.ride=r; this.law=law; this.step=r.n;
    if (cut>0 && cut>=this.loss) {
      this.loss=cut;
      this.peak=r.n;
      this.row[0]=total;
      this.row[1]=a.applied;
    }
  }
  // The temporary replay ends here. Carry only the unfinished interval
  // back to the live rider, never a reference to the replay's rider.
  resume(source, rider) {
    if (!source.ride || rider.n!==source.step+1 || !(source.loss>0)) return;
    this.ride=rider; this.step=source.step; this.law=source.law;
    this.peak=source.peak; this.loss=source.loss; this.row.set(source.row);
  }
  take(r) {
    const ok=this.ride===r && r.n===this.step+1 && this.loss>0;
    this.clear();
    if (!ok) return;
    this.row[2]=(this.step-this.peak)*r.h*1000;
    return this.row;
  }
}
export class Scope {
  mids = [];
  through = -1;
  // Index by the preceding chart row. A blank law means unavailable
  // rig. A present law with blank geometry is an unsupported tick.
  between(i, R) {
    const c=this.c, eligible=c.w?.free && c.l && R.kind==='surf' &&
      R.mode==='stand' && !R.foil && !R.tow && !R.gear.straps && !R.gear.lies;
    const block=Math.floor(i/PART), a=i%PART*halfWidth;
    if (!eligible && !this.mids[block]) return;
    const p=this.mids[block] ||= new Float32Array(PART*halfWidth).fill(NaN);
    p.fill(NaN,a,a+halfWidth);
    if (!eligible) return;
    p[a]=c.l.law.log;
    if (!c.massLean) return;
    p.set(c.massLean,a+1);
    const m=a+1+leanKeys.length;
    if(c.motion) for (let j=0;j<6;j++) p[m+j]=c.motion[j];
    for(let j=0;j<3;j++) {
      p[m+6+j]=R.frame.n[j];
      p[m+9+j]=R.frame.t[j];
    }
    // Compare the accepted command and aim from the same completed tick,
    // even between chart rows during a sweep or a real release.
    p[m+12]=c.w?.response?.requested ?? NaN;
  }
  balanceAt(t) {
    // Display only a completed input tick. Round away timestamp noise.
    const tick=Math.floor((t-this.t0)/STEP+1e-6);
    const i=Math.floor(tick/EACH);
    if (tick<1 || tick>this.through || i<this.from || i>this.n) return blank;
    // The first full chart row is the end of tick one.
    if (tick===1 || !(tick%EACH)) return id=>this.v(i,id);
    const p=this.mids[Math.floor(i/PART)], a=i%PART*halfWidth;
    if (!p || !Number.isFinite(p[a])) return blank;
    return id=>id==='mass.active'?1:p[a+(halfIndex.get(id)??NaN)]??NaN;
  }
  previous;
  // Unlike edition this counts discontinuities, not ordinary new rows.
  generation = 0;
  // The same plan can be ridden differently on a loop. Its tail is no
  // longer ours when backTo restores an exact moment without any tap.
  trimAt(tick) {
    this.through=Math.min(this.through,tick);
    this.stops.clear(); this.aimStop.clear();
    this.generation++;
    this.previous=undefined;
    if (this.n*EACH>tick) {
      this.n=Math.floor(tick/EACH);
      this.edition++;
    }
  }
  // The observer may have missed a seek or a second visit to the same
  // tick while detached. A pause can rebuild it from the current log.
  reattach() {
    if (this.n<0) return;
    this.previous=undefined;
    this.plan=null;
    this.mids=[]; this.through=-1;
    this.n=-1;
    this.from=0;
    this.edition++;
  }
  // Freeze the completed pass before backTo rewrites rows. The restoration
  // itself may replay the approach, replace the ride or return a new plan.
  // Bind only *after* that synchronous call, at the original tick.
  savePass(game, start, stop, number, ending) {
    this.previous = undefined;
    const plan=game.plan, field=game.field, gear=game.choice.gear;
    const end=Math.min(this.last(game),stop);
    if (!plan || this.plan!==plan || game.watch!==this || game.choice.kind!=='surf' ||
        start<1 || Math.floor(end/EACH)<=Math.floor(start/EACH) || !number || this.n<Math.floor(end/EACH) ||
        this.from>Math.floor(start/EACH)+1 || end-start>Math.ceil(28/STEP)) return;
    const pass=new PreviousPass(this,game,start,end,number,ending);
    return () => {
      if (game.plan===plan && game.watch===this && game.field===field &&
          game.choice.gear===gear && game.count===start && game.state==='ready')
        this.previous=pass;
    };
  }

  massLean = new FixedLean();
  reach = new ReachTrace();
  shoulder = new Shoulder();
  stops = new ShoulderStops();
  // An exact rewind between chart samples resumes with the first
  // four solves already complete. Game.keep saves just their pending cut.
  aimStop = new AimStop();
  thumbTurn = {};
  stroke = {};
  legStep;
  legRide;
  unloaded = 0;
  clipped = NaN;
  clearLeg() {
    this.legStep=undefined; this.legRide=undefined;
    this.unloaded=0; this.clipped=NaN;
    this.c.leg=this.c.pump=this.c.stroke=this.c.unload=this.c.clip=undefined;
  }
  // Before legs() the previous load still belongs to the preceding
  // substep. Count each substep exactly once across the 60 Hz sample.
  legTap(r, foot) {
    const b=legBefore(r,foot);
    if (!b) { this.clearLeg(); return; }
    if(this.legRide!==r || this.legStep?.n!==b.n-1)this.clearLeg();
    else if(b.priorN===0 && b.priorWet>0)this.unloaded+=r.h;
    this.legStep=b; this.legRide=r;
    if(Math.abs(b.wantRate)>b.cap && !(Math.abs(this.clipped)>=Math.abs(b.wantRate)))
      this.clipped=b.wantRate;
  }
  readLeg(g,plot) {
    const r=g.ride, b=this.legStep, mode=g.pumpMode, C=this.c;
    if(mode===undefined||!b||this.legRide!==r||b.n!==r.n-1){this.clearLeg();return;}
    // The pad layout can change between two 120 Hz ticks. The feet
    // still carried the preceding load, even if this is their first
    // stroke on a different pad. Keep the full physical interval.
    if (!plot) return;
    const row=legAfter(r,b);
    if (!row) { this.clearLeg(); return; }
    C.leg=row; C.pump=mode; C.clip=this.clipped;
    const p=g.hands?.stroke?.(g.count-1,this.stroke);
    C.stroke=p?.separate===mode?p:undefined;
    C.unload=this.unloaded+row.gap*r.h;
    this.unloaded=0; this.clipped=NaN;
    // No credit next time for the force already read at this boundary.
    this.legStep=undefined;
  }
  roll = new Float64Array(rollKeys.length);
  motion = new AimMotion();
  resetMotion() { this.aimStop.clear(); this.clearLeg(); this.generation++; this.previous=undefined; this.motion.clear(); this.c.motion = undefined; this.massLean.clear(); this.c.massLean=undefined; this.c.roll=undefined; this.shoulder.clear(); this.stops.clear(); this.c.turnPeak=NaN; this.c.shoulder=this.c.thumbTurn=this.c.follow=undefined; this.reach.clear(); this.c.stop=undefined; }
  constructor() {
    this.parts = []; this.plan = null; this.from = 0; this.n = -1; this.t0 = 0; this.edition = 0; const C = this.c = { R: null, I: null, w: null, f: null, l: null, h: null, swing: 0, rise: 0, tilt: 0, fall: 0, rope: null, acts: {}, used: NaN };
    // The chart decimates several solves. Keep the immediately preceding
    // basis in this observer, outside the ride and all its saved moments.
    const course = new Float64Array(travelKeys.length);
    const responsePose = new Float64Array(10);
    const prior = frame(), D = 180/Math.PI;
    const wrap = deg => D*Math.atan2(Math.sin(deg/D), Math.cos(deg/D));
    let previous = null, step = -1, error = NaN, previousLaw = '';
    this.tap = o => {
      if (o.law) C.l = o;
      else if ('asked' in o) {
        C.w = o;
        const r = o.free && C.l?.c.k;
        // The fixed foot origin and deck axes belong to this solve, before
        // integration. A seek, orbit or interpolated drawing must not move them.
        C.responsePose = undefined;
        if (o.response && r && C.l) {
          this.aimStop.record(r,C.l.law.id,o.response);
          const x = r.footX();
          for (let i=0; i<3; i++) {
            responsePose[i] = r.X[i] + x*r.R[3*i] + r.deck*r.R[3*i+1];
            responsePose[3+i] = r.R[3*i];
            responsePose[6+i] = r.R[3*i+2];
          }
          responsePose[9] = !r.dry && r.hull.wetted > 0 && r.frame.sense.ready ? 1 : 0;
          C.responsePose = responsePose;
        } else this.aimStop.clear();
        if (r && C.l) this.massLean.record(r, !!o.aligned, C.l.law.id);
        else this.massLean.clear();
        C.course = r && sampleTravel(r,course) ? course : undefined;
        C.centreError = r && r.frame.sense.ready ? centreError(r) : NaN;
        C.frameDelta = C.seenRate = NaN;
        if (r && C.l && r.mode === 'stand' && r.frame.sense.ready && r.frame.sense.valid && r.hull.wetted > 0) {
          if (previous === r && previousLaw === C.l.law.id && r.n === step + 1) {
            // Same current centre and aim in both frames. Restore the
            // filtered normal tip already subtracted in bankRate.
            C.frameDelta = wrap(C.centreError - centreError(r,prior))/r.h + D*r.tipV;
            C.seenRate = wrap(C.centreError - error)/r.h;
          }
          for (let j = 0; j < 3; j++) {
            prior.n[j] = r.frame.n[j];
            prior.b[j] = r.frame.b[j];
          }
          previous = r;
          previousLaw = C.l.law.id;
          step = r.n;
          error = C.centreError;
        } else previous = null;
        // trunk() uses the last completed solve, before legs() updates it.
        C.hipWeight = r ? r.lastN / (r.mr * G) : NaN;
      } else {
        C.f = o;
        const r = C.l?.c.k;
        if (r && C.l && C.w?.free && C.w.aligned)
          this.stops.record(r,C.l.law.id,this.shoulder.record(r,C.l.c.I.twist));
        else { this.shoulder.clear(); this.stops.clear(); }
        if (r && C.l && this.massLean.current(r)) this.reach.record(r,C.l.law.id,o);
        else this.reach.clear();
        if (r && C.l && C.w?.free && C.w.aligned) this.legTap(r,o);
        else this.clearLeg();
        // The leg root moves in every free surf strategy. Use the same
        // post-shuffle instant as the forces, even between chart rows.
        if (r && C.l && C.w?.free && C.w.response)
          this.motion.record(r, !!C.w.aligned, C.l.law.id);
        else this.motion.clear();
      }
    }; // held by the ride: a function, for then no copy of the ride (moments.js) looks inside
  }
  row(i) { const p = this.parts[Math.floor(i / PART)]; return p ? p.subarray(i % PART * N, (i % PART + 1) * N) : null; }
  v(i, id) { return i < this.from || i > this.n ? NaN : this.parts[Math.floor(i / PART)][i % PART * N + INDEX[id]]; }
  at(t) { const i = Math.round((t - this.t0) * HZ); return i < this.from || i > this.n + 1 ? -1 : Math.min(i, this.n); }
  time(i) { return this.t0 + i / HZ; }
  last(game) { return Math.min(game.state === 'over' ? game.stop : game.count, Math.floor(game.log.length / FIELDS.length)); }
  whole(game) { return this.plan === game.plan && this.from <= 1 && this.n >= Math.floor(this.last(game) / EACH) - 1; } // from its start to its end: it may have been off for a while
  // After each step of the game that is not after the end of the ride
  take(game) {
    this.previous?.observe(game);
    this.c.motion = this.motion.read(game.ride);
    this.c.massLean = this.massLean.read(game.ride);
    this.c.roll = this.c.massLean && sampleRollBudget(game.ride,this.roll) ? this.roll : undefined;
    // Consume a solve even between plotted rows. A 120 Hz step never
    // inherits values from another sample, a fall or a different scheme.
    this.c.shoulder = this.shoulder.read(game.ride);
    this.c.follow = this.c.shoulder ? game.shoulderMode : undefined;
    const h = this.c.follow === undefined ? undefined : game.hands?.read(game.count-1, this.thumbTurn);
    this.c.thumbTurn = h && h.follow === this.c.follow ? h : undefined;
    this.c.returnMode = game.returnMode;
    this.c.lift = game.lifts?.get(game.count - 1);
    // At one tenth speed the 150 ms release may occupy a single
    // command between two 60 Hz chart rows. Retain the up, never a
    // stale "time left" or a fabricated intermediate steering sample.
    this.c.liftStart = this.c.lift?.[0];
    if (!this.c.lift && this.c.returnMode !== undefined && game.lifts?.size) {
      const previous = game.count - 2;
      const code = game.log[previous*width + SETUP];
      if (returnOf(code) === this.c.returnMode) this.c.liftStart = game.lifts.get(previous)?.[0];
    }
    const C = this.c, n = game.count; const down = game.ride.mode === 'swim' && !(this.v(this.n, 'fell') > 0) /* the step in which he falls is the last one of the ride: it has a row in any case, for it says why */;
    const plot = n === 1 || n % EACH === 0 || down;
    this.readLeg(game,plot);
    if (plot) C.aimStop=this.aimStop.take(game.ride);
    C.turnPeak=this.stops.take(game.ride,C.follow,plot,C.thumbTurn);
    C.rateHit=this.stops.skippedRate;
    C.aimHit=this.stops.skippedAim;
    this.through=n;
    // An odd fall also writes a chart row. Clear that half-row here:
    // a prior pass through this tick may still have had support.
    if (n%EACH && this.plan===game.plan && n>1) this.between(Math.floor(n/EACH), game.ride);
    if (!plot) { C.w = C.f = C.l = null; return; } C.stop=this.reach.read(game.ride,!!C.roll); const i = down ? Math.ceil(n / EACH) : Math.floor(n / EACH), R = C.R = game.ride; C.I = game.hold; this.kind = R.kind; if (this.plan !== game.plan || n === 1 || i > this.n + 1 || i < this.from) { this.mids=[]; this.plan = game.plan; this.from = i; this.n = i - 1; this.edition++; }
    this.t0 = game.t - n * STEP; const before = i > this.from ? i - 1 : -1, vx = this.v(before, 'vx'), vz = this.v(before, 'vz'), old = this.v(before, 'swing'), x = R.Vr[0], z = R.Vr[2], v = Math.hypot(x, z), a = vx === vx && v > 0.5 ? ((z - vz) * x - (x - vx) * z) / v * HZ : 0; C.swing = (old || 0) + (a - (old || 0)) * Math.min(1, 1 / HZ / 0.1); // m/s2 across his path, from above, + to the right. From the row before, not from a number kept here: so it is right after going back, too
    const w = R.pb?.[R.SHEET], ny = w?.ok ? w.n[1] : 0, part = Math.min(1, 1 / HZ / 0.1), soft = (id, now, first) => { const was = this.v(before, id); return was === was ? was + (now - was) * part : first; }, vy = this.v(before, 'vy'); C.rise = soft('rise', vy === vy ? (R.Vr[1] - vy) * HZ : 0, 0); // m/s2 up
    C.tilt = v > 0.5 && ny > 0.15 ? soft('tilt', (w.n[0] * z - w.n[2] * x) / v / ny, (w.n[0] * z - w.n[2] * x) / v / ny) : NaN; // how the face climbs to the right of his path, m a m: over 0.1 s, a metre or so of his way
    C.fall = v > 0.5 && ny > 0.15 ? soft('fall', (w.n[0] * x + w.n[2] * z) / v / ny, (w.n[0] * x + w.n[2] * z) / v / ny) : NaN; // and how it falls ahead of him
    C.railRaw = game.railRaw; C.railCue = game.railCue;
    C.rope = this.placed(game, R, C.I, before);
    C.h = C.w || C.l && runsFree(R, C.I) /* getting up, the law has the thumb before his balance has its say */ ? leanOf(R, C.I, C.w, C.rope) : null; C.used = SIGNALS[INDEX['used.got']].of(C); const ease = 1 - Math.exp(-1 / HZ / FADE); for (const q of ACTS) { const [s, n] = q.of(C), was = this.v(before, `act.${q.id}`) || 0, old = this.v(before, `act.${q.id}.n`), to = was + (s - was) * ease; C.acts[q.id] = [to < 0.004 ? 0 : to, n !== n ? (to > 0.02 ? old : NaN) : !q.exact && old === old && was > 0.02 ? old + (n - old) * ease : n]; } /* what acts comes and goes softly, from the row before: so it is right after going back, too */ const p = this.parts[Math.floor(i / PART)] ||= new Float32Array(PART * N), o = i % PART * N; for (let k = 0; k < N; k++) p[o + k] = SIGNALS[k].of(C); this.n = i; C.w = C.f = C.l = C.h = C.R = C.I = C.rope = null; // what he had in his head is of this step only
  }
  // Behind the ski or a boat, helped, the pad's number for the thumb is no thumb: game.js (aside, keeps) has put the lean there that takes him to the place which the thumb means. In a replay too, so that place is found again from it. on: 1 on the rope, 0.5 in the row in which he lets go, where the lean is still that one, 2 behind the boat. to, off: the place he makes for, and where he is: rad off the way of the ski, + to his right, or m from the line of the boat, + to the side of its wave
  placed(game, R, I, before) {
    const w = R.tow, F = game.field, was = this.v(before, 'rope'), kept = to => to === to ? to : this.v(before, 'place.in') /* he asks for all he may: what was before */; if (R.kind !== 'surf' || !(I.assist.B >= 0.5) || I.line === null || I.look !== null || !w?.rides && !(F.table && (R.mode === 'stand' || w))) return was === 1 ? { on: 0.5, to: NaN, off: NaN, turns: 0 } : null;
    const h = w?.rides ? Math.atan2(w.v[2], w.v[0]) : F.run.heading, c = Math.cos(h), s = Math.sin(h), a = R.headingNow() - h;
    if (!w?.rides) { const q = F.side, e = F.inBoat(R.X[0], R.X[2], game.t, [0, 0])[1], ve = q * (c * R.V[2] - s * R.V[0]), to = kept(meantBehind({ e, ve, heading: q * Math.atan2(Math.sin(a), Math.cos(a)), bank: q * (R.info.bank || 0) }, I.line, q, pocketOf(R.gear.board, F.load))); return { on: 2, to, off: e, turns: 0, x: -s * q * (to - e), z: c * q * (to - e) /* the way there in the world, m */ }; }
    const x = R.Xr[0] - w.at[0], z = R.Xr[2] - w.at[2], off = Math.atan2(c * z - s * x, -(c * x + s * z)), now = (c * (R.Vr[2] - w.v[2]) - s * (R.Vr[0] - w.v[0])) / (Math.hypot(x, z) || 1), old = this.v(before, 'rope.turns'), turns = was === 1 ? now - (now - old) / EACH : now, D = 180 / Math.PI; // he was asked before this step, and that is where he was then
    return { on: 1, to: kept(D * meantBy({ off: off - now * STEP, turns, heading: a }, I.line)), off: D * off, turns: now };
  }
  *fill(game, make) {
    const generation=this.generation;
    const n = this.last(game); if (this.whole(game) || !(n > 1) || !game.plan) return; const S = new Scope(), g = make(), log = game.log.slice(0, n * FIELDS.length), plan = game.plan; g.set({ ...game.choice }); g.watch = S; yield* g.lead(plan, log, n, new Map(game.lifts), game.hands);
    // A rewind may leave the same plan and identical bytes in the old
    // tail. Never stitch unplayed data onto the new pass.
    if (this.generation !== generation || this.last(game)<n ||
        game.plan!==plan || log.some((v,i)=>!sameInput(v,game.log[i]))) return; /* he is on another ride by now, or went back in it and rode on another way */ if (this.plan !== plan) { this.n = S.n; this.plan = plan; this.mids=[]; this.through=-1; }
    // Inspection was enabled while paused halfway through a chart row.
    if (game.watch===this && game.ride && game.count===n && S.through===n && n%EACH)
      this.aimStop.resume(S.aimStop,game.ride);
    // An observer can still be recording while the earlier rows rebuild.
    // Do not overwrite the newer suffix or expose an old, truncated one.
    if (this.through<=S.through) this.mids=S.mids;
    else for(let i=S.from;i*EACH+1<=S.through;i++) {
      const k=Math.floor(i/PART), a=i%PART*halfWidth, p=S.mids[k];
      if (p) (this.mids[k] ||= new Float32Array(PART*halfWidth).fill(NaN))
        .set(p.subarray(a,a+halfWidth),a);
      else this.mids[k]?.fill(NaN,a,a+halfWidth);
    }
    this.through=Math.max(this.through,S.through);
    this.n = Math.max(this.n, S.n); this.t0 = S.t0;
    for (let i = S.from; i <= Math.min(S.n, this.n); i++) (this.parts[Math.floor(i / PART)] ||= new Float32Array(PART * N)).set(S.row(i), i % PART * N); this.from = Math.min(S.from, this.from); this.edition++;
  }
  csv(a = this.from, b = this.n) { const L = ['t,' + SIGNALS.map(s => s.id + (s.plot ? ` [${s.plot.unit}]` : '')).join(',')]; for (let i = Math.max(a, this.from); i <= Math.min(b, this.n); i++) L.push((i / HZ).toFixed(3) + ',' + [...this.row(i)].map(v => v === v ? +v.toPrecision(5) : '').join(',')); return L.join('\n'); }
}
