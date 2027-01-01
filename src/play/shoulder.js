import { clamp, DEG, dot, G, TUNED } from './parts.js';

// Stance offset rad, rates rad/s, moments N m, load fraction, world positions m.
// f and r are the board's physical nose and right. Q is the shuffled leg root,
// C the rider mass, O the board mass. Only m is expressed in board coordinates.
export const shoulderKeys = [
  'target','angle','spin','board','spring','brake','request','clipped','load','applied',
  'other','limit','couple','mx','my','mz','fx','fy','fz','rx','ry','rz',
  'qx','qy','qz','cx','cy','cz','ox','oy','oz'
];

const standing = k => k.kind==='surf' && k.mode==='stand' && k.free &&
  !k.tow && !k.foil && !k.gear.straps && !k.gear.lies && !k.cmd && !k.limitSupport &&
  !k.footContact && !k.lost && !k.dry && k.hull.wetted>0 && k.frame.sense.ready;

export class Shoulder {
  ride;
  step = -1;
  row = new Float64Array(shoulderKeys.length);

  clear() { this.ride=undefined; this.step=-1; }

  // Feet tap after shuffle, immediately before trunk(). Last solve of a tick wins.
  // Optional return for interval history only. Signed raw N m when the
  // request exceeds a stop, zero inside, undefined if absent or prior load is zero.
  record(k, twist) {
    if (!standing(k) || !(k.mr>0 && k.h>0 && Math.abs(twist)<=1) ||
        !Number.isFinite(k.lastN) || !Number.isFinite(k.mr)) {
      this.clear();
      return;
    }
    this.ride=k;
    this.step=k.n;
    const d=this.row, { R, W, spin, X, Xr }=k, x=k.footX()+k.shift;
    d[0]=twist*70*DEG;
    d[1]=spin.a[1];
    d[2]=spin.w[1];
    d[3]=-(R[3]*W[0]+R[4]*W[1]+R[5]*W[2]); // world down, right positive
    const servo=TUNED.MUSCLE.SERVO;
    d[4]=servo[1]*(d[0]-d[1]);
    d[5]=-servo[2]*(d[2]-d[3]);
    d[6]=d[4]+d[5];
    d[7]=clamp(d[6],-servo[3],servo[3]);
    if (!Number.isFinite(d[6])) {
      this.clear();
      return;
    }
    d[8]=clamp(k.lastN/(k.mr*G),0,1);
    d[11]=0.25*Math.max(0,k.lastN); // independent cap, no one-weight ceiling
    for (let i=0;i<3;i++) {
      d[16+i]=R[3*i];
      d[19+i]=R[3*i+2];
      d[22+i]=X[i]+x*R[3*i]+k.deck*R[3*i+1];
      d[25+i]=Xr[i];
      d[28+i]=X[i];
    }
    if (d[8]>0) return d[6]===d[7] ? 0 : d[6];
  }

  // Consume once after legs(). Copy the borrowed row before the next tap.
  read(k) {
    const match=this.ride && this.ride===k && k.n===this.step+1;
    this.clear();
    if (!match || !standing(k)) return;
    const { T, lastN }=k, { feet, P, e, eb }=T, wet=dot(k.pushed,k.frame.sense.contact.n);
    if (!(wet>0 && lastN>0 && feet[1]<0 && k.legLen>1e-6) || !Number.isFinite(wet+lastN+k.hull.wetted)) return;
    const d=this.row, J=TUNED.MUSCLE.SERVO[0];
    d[9]=-k.tw; // right-positive torso effort. Physical torso torque is k.tw * e.
    d[10]=dot(T.Mo,e)-dot(T.M,e);
    d[12]=clamp(d[10]+d[9],-d[11],d[11]); // board free couple along +e
    // The pressure force changes spin.w again after the angle has advanced.
    const angle=d[1]+(d[2]+d[9]/J*k.h-d[3])*k.h;
    if (!(Math.abs(d[7]*d[8]-d[9])<1e-8 && Math.abs(k.spin.a[1]-angle)<1e-10)) return;
    let ff=0, rr=0, fr=0;
    for (let i=0;i<3;i++) {
      ff+=d[16+i]*d[16+i];
      rr+=d[19+i]*d[19+i];
      fr+=d[16+i]*d[19+i];
      if (!(Math.abs(d[25+i]-d[22+i]-k.legLen*e[i])<1e-7)) return;
      const a=(i+1)%3, b=(i+2)%3;
      d[13+i]=feet[3+i];
      // Check the delivered couple against all three components of m - P × F.
      const free=d[13+i]-(P[a]*feet[b]-P[b]*feet[a]);
      if (!(Math.abs(free-d[12]*eb[i])<1e-7)) return;
    }
    if (Math.abs(ff-1)+Math.abs(rr-1)+Math.abs(fr)>1e-6) return;
    for (let i=0;i<d.length;i++) if (!Number.isFinite(d[i])) return;
    return d;
  }
}

// A 60 Hz chart can skip a whole tick and several trunk solves. Retain
// only a signed peak demand that hit a stop in this continuous interval.
// It does not replace any value in the final instantaneous sample.
export class ShoulderStops {
  ride;
  step = -1;
  law = '';
  current = NaN;
  previous = NaN;
  mode;
  // Ticks that hit the two upstream stops can disappear just as easily.
  // Save only the hidden hit. The plotted tick draws its own raw values.
  skippedRate=NaN;
  skippedAim=NaN;
  rate=NaN;
  aim=NaN;

  clear() {
    this.ride=undefined;
    this.current=this.previous=NaN;
    this.skippedRate=this.skippedAim=this.rate=this.aim=NaN;
    this.mode=undefined;
  }
  record(k, law, demand) {
    if (demand===undefined) { this.clear(); return; }
    if (k!==this.ride || this.law!==law || this.step+1!==k.n) this.clear();
    this.ride=k; this.step=k.n; this.law=law;
    if (!(Math.abs(this.current)>Math.abs(demand))) this.current=demand;
  }
  take(k, follow, plot, hand) {
    if (follow===undefined || k!==this.ride || k.n!==this.step+1 || !Number.isFinite(this.current)) {
      this.clear();
      return NaN;
    }
    const peak=this.mode===follow && Math.abs(this.previous)>Math.abs(this.current)
      ? this.previous : this.current;
    const lead=hand && !follow && hand.follow===follow;
    this.skippedRate=lead && this.mode===follow ? this.rate : NaN;
    this.skippedAim=lead && this.mode===follow ? this.aim : NaN;
    this.rate=!plot && lead && hand.rate!==hand.capped ? hand.rate : NaN;
    this.aim=!plot && lead && hand.raw!==hand.bound ? hand.raw : NaN;
    this.mode=follow;
    this.previous=plot ? NaN : peak;
    this.current=NaN;
    return peak;
  }
}
