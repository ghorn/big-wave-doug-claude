
// About the board COM on its physical nose axis, right rail down positive.
// N·m for the first four, then rad/s², m from COM to deck, N of compression.
export const rollKeys = ['foot','environment','gyro','cross','acceleration','deckY','up'];

// Call after integration only for the same ride's aligned standing tap at n-1.
// wb, b and T.feet still belong to that solve. No averaging between chart rows.
export function sampleRollBudget(k, out) {
  out.fill(NaN,0,rollKeys.length);
  if (out.length < rollKeys.length || k.kind !== 'surf' || k.mode !== 'stand' ||
      k.tow || k.foil || k.gear.straps || k.gear.lies || k.dry || k.lost ||
      !(k.hull.wetted > 0) || !k.frame.sense.ready) return false;

  const { pushed, lastN, wb, b, h, I, Ixy, deck, T } = k;
  const n = k.frame.sense.contact.n;
  const wet = pushed[0]*n[0] + pushed[1]*n[1] + pushed[2]*n[2];
  const up = -T.feet[1]; // Reaction along deck up, distinct from leg and water load.
  if (!(wet > 0 && lastN > 0 && up > 0 && h > 0 && I[0] > 0 && I[2] > 0 &&
        I[0]*I[1] > Ixy*Ixy)) return false;
  if (![wet,lastN,up,h,k.hull.wetted,deck].every(Number.isFinite)) return false;

  // Same half-step as Ride.sub. Use private scratch, never k.T.
  const mid = [0,0,0];
  k.gyro(wb,mid);
  k.gyro(mid,mid,wb);
  const foot = T.feet[3], gyro = mid[0], acceleration = b[3]/h;
  // Hx = Ixx wx - Ixy wy. Environment includes slam and implicit water reaction.
  // Ixx * acceleration = foot + environment - gyro + cross.
  const cross = Ixy*b[4]/h;
  const environment = I[0]*acceleration - cross + gyro - foot;
  if (!Number.isFinite(environment)) return false;
  out[0] = foot;
  out[1] = environment;
  out[2] = gyro;
  out[3] = cross;
  out[4] = acceleration;
  out[5] = deck;
  out[6] = up;
  return true;
}

// Keep a short-lived request that exceeded the available reach between
// chart rows. Record each axis separately. Their maxima need not coincide.
// Signed excess in cm, boundary and orthogonal coordinate in cm, age in ms.
export const stopKeys = ['fore','foreEdge','foreSide','foreAge',
  'side','sideEdge','sideFore','sideAge'];
export class ReachTrace {
  data = new Float64Array(stopKeys.length);
  ride;
  law = '';
  n = -1;

  clear() {
    this.ride=undefined;
    this.n=-1;
    this.data.fill(NaN);
  }

  record(k, law, f) {
    // This is the pressure request before the first clamp, distinct from
    // where the feet end up after lag and the final moving constraint.
    if (k!==this.ride || k.n!==this.n+1 || this.law!==law ||
        !k.frame.sense.valid || !(k.lastN>0)) this.clear();
    this.ride=k;
    this.law=law;
    this.n=k.n;
    const x=Math.max(f.back,Math.min(f.front,f.ax));
    const z=Math.max(f.left,Math.min(f.right,f.az));
    this.peak(0,f.ax-x,x,z);
    this.peak(4,f.az-z,z,x);
  }

  peak(i,d,bound,across) {
    const a=this.data;
    if (!d || !Number.isFinite(d) || Math.abs(100*d)<Math.abs(a[i])) return;
    a[i]=100*d;
    a[i+1]=100*bound;
    a[i+2]=100*across;
    a[i+3]=this.n;
  }

  // Consume only on a displayed chart row. Never carry a peak through
  // a gap, replay seek, a new ride, strategy change or loss of contact.
  read(k, loaded) {
    if (!loaded || this.ride!==k || this.n+1!==k.n) {
      this.clear();
      return undefined;
    }
    const a=this.data;
    for (let i=3;i<a.length;i+=4) a[i]=(this.n-a[i])*k.h*1000;
    this.ride=undefined;
    return a;
  }
}
