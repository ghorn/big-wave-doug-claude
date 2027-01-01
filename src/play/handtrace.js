
// A packed ride keeps the actual command. Neither the position before the
// cap nor the filtered derivative can be recovered from that command.
// Keep the measurements with an in-memory take only, never in shared text.
const WIDTH = 16, BLOCK = 1200;
const takes = new WeakMap();
export class HandTrace {
  parts = [];
  end = 0;

  // One row per input tick, indexed exactly like Game.log. Pages are sparse
  // during the paddle and other schemes. A gap cannot inherit the last row.
  write(n, q, p) {
    const a = this.parts[Math.floor(n / BLOCK)] ??= new Float32Array(BLOCK * WIDTH);
    const i = (n % BLOCK) * WIDTH;
    a[i] = q.follow ? 2 : 1; if (!q.on) a[i] = -a[i];
    a[i+1] = q.x; a[i+2] = q.rate; a[i+3] = q.capped;
    a[i+4] = q.filtered; a[i+5] = q.steady; a[i+6] = q.lead;
    a[i+7] = q.raw; a[i+8] = q.bound; a[i+9] = q.blend;
    // Both side and vertical input use the same blend, on this step.
    a[i+10]=p ? (p.separate ? 2 : 1)*(p.on ? 1 : -1) : 0;
    if(p) {
      a[i+11]=p.weight; a[i+12]=p.y; a[i+13]=p.mean;
      a[i+14]=p.delta; a[i+15]=p.crouch;
    }
    this.end = n+1;
  }
  read(n, out = {}) {
    if (n < 0 || n >= this.end || !Number.isInteger(n)) return;
    const a = this.parts[Math.floor(n / BLOCK)], i = (n % BLOCK) * WIDTH;
    if (!a?.[i]) return;
    out.on = a[i] > 0;
    out.follow = Math.abs(a[i]) === 2;
    out.x = a[i+1]; out.rate = a[i+2]; out.capped = a[i+3];
    out.filtered = a[i+4]; out.steady = a[i+5]; out.lead = a[i+6];
    out.raw = a[i+7]; out.bound = a[i+8]; out.blend = a[i+9];
    return out;
  }
  stroke(n,out={}) {
    if(n<0 || n>=this.end || !Number.isInteger(n))return;
    const a=this.parts[Math.floor(n/BLOCK)],i=(n%BLOCK)*WIDTH;
    if(!a?.[i+10])return;
    out.on=a[i+10]>0;
    out.separate=Math.abs(a[i+10])===2;
    out.weight=a[i+11]; out.y=a[i+12]; out.mean=a[i+13];
    out.delta=a[i+14]; out.crouch=a[i+15]; out.blend=a[i+9];
    return out;
  }
  // Only the final page can still change. Rewinding a live take must leave
  // its old replay intact, even within the same tenth of a second.
  before(n) {
    const c = new HandTrace();
    c.end = Math.min(n, this.end);
    const full = Math.floor(c.end / BLOCK), rest = c.end % BLOCK;
    c.parts = this.parts.slice(0, full);
    const last = this.parts[full];
    if (rest && last) {
      const page = c.parts[full] = new Float32Array(BLOCK * WIDTH);
      page.set(last.subarray(0, rest * WIDTH));
    }
    return c;
  }
  keep(r, n) {
    if (this.end) takes.set(r, this.before(n));
    return r;
  }
  static of(r) { return takes.get(r); }
}
