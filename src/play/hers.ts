// What Savannah does on her lounger beside surfing: she drinks her margarita by the straw, reads, scrolls, and has buds in her ears. No page in here; it is stepped with the ride, 120 times a second, so a retry, a ride code and the film all tell the same.
//   const her = new Hers();  her.reset();  her.step(dt, code, { vel, over });   her.write(rider)  puts HERS numbers in rider.hers, for the figure (body.js), what she holds (props.js) and the replay;   her.busy  0..1 for the ride
// code: which of her buttons are down in this step, a sum of BUTTON. They are presses, not states: what follows from them is kept here, and goes back with the ride when an earlier moment comes back (moments.js), so the row of buttons only shows it and remembers nothing.
export const BUTTON = { drink: 1, read: 2, buds: 4, feed: 8, flick: 16, like: 32 };
export const HERS = 12, AT = { sip: 0, level: 1, sx: 2, sz: 3, read: 4, feed: 5, buds: 6, ear: 7, page: 8, posts: 9, spill: 10, likes: 11 }; // sip: glass at her mouth; level: how full; sx, sz: slope of the drink in the glass, world; read, feed: that far before her face; ear: hand at the ear; page: pages turned; posts, likes: moved on in the feed, and liked; spill: how fast it runs over
// Estimated: a glass holds five or six long draughts; arms as unhurried as she is. The drink swings in its glass at sqrt(1.84 g / r), r 0.066 m, which is known of round vessels; her arm takes out most of the shaking.
const SIP = 2.5, DRINKS = 0.14, ARM = 0.6, OUT = 0.9, EAR = 1.25, SWING = Math.sqrt(1.84 * 9.81 / 0.066), LOOSE = 0.10, SOAKS = 0.30, RIM = 0.091, WIDE = 0.066;
const TRIM = [3, 3]; // s: so long on the wave she holds on as well as ever, whatever her hands do, and so long until they count in full: a wave is not lost in its first seconds for a page of a book
export const BUSY = { right: 0.6, left: 0.4 }; // how much of her hold on the lounger each hand is worth
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, toward = (x: number, to: number, by: number) => x < to ? Math.min(to, x + by) : Math.max(to, x - by), ease = (x: number) => x * x * (3 - 2 * x);
// How high the drink stands over the middle of her fist, in m, and how wide it is there: the inside of the glass as savannah.js has it.
export const height = (level: number) => level > 0 ? 0.034 + 0.047 * Math.sqrt(level) : 0.030;
const IN = [[0.030, 0.009], [0.034, 0.018], [0.046, 0.0235], [0.052, 0.032], [0.060, 0.047], [0.072, 0.0575], [0.081, 0.0615], [0.091, 0.065]];
export const width = (y: number) => { for (let i = 1; i < IN.length; i++) if (y <= IN[i][0]) { const [a, r] = IN[i - 1], [b, s] = IN[i]; return r + (s - r) * clamp((y - a) / (b - a), 0, 1); } return IN[IN.length - 1][1]; };
export class Hers {
  constructor() { this.v = [0, 0, 0]; this.reset(); }
  reset() { this.last = 0; this.level = 1; this.sipFor = 0; this.sipped = 0; this.drunk = 0; this.spilt = 0; this.sip = this.read = this.feed = this.ear = 0; this.reads = this.feeds = this.buds = false; this.earFor = 0; this.page = 0; this.pageFor = 0; this.posts = this.likes = 0; this.sx = this.sz = this.vx = this.vz = this.ax = this.ay = this.az = 0; this.spill = 0; this.lost = false; this.known = false; this.rides = 0; }
  get busy() { return ease(clamp((this.rides - TRIM[0]) / TRIM[1], 0, 1)) * (Math.max(this.read, this.feed, this.ear) * BUSY.right + this.sip * BUSY.left); }
  get drinking() { return this.sipFor > 0; }
  step(dt: number, code: number, { vel = null, over = false, begun = true }: { vel?: number[] | null; over?: boolean; begun?: boolean } = {}) {
    const now = code & ~this.last; this.last = code;
    if (over) { if (!this.lost) { this.lost = true; this.gone = { read: this.read > 0.3, feed: this.feed > 0.3, buds: this.buds }; this.reads = this.feeds = this.buds = false; this.sipFor = this.earFor = 0; this.level = 0; } this.sip = this.read = this.feed = this.ear = this.spill = 0; return; } // the sea has it all now
    if (now & BUTTON.drink) this.sipFor = Math.max(this.sipFor, SIP); else if (code & BUTTON.drink) this.sipFor = Math.max(this.sipFor, 0.5); // held: she goes on
    if (now & BUTTON.read) { this.reads = !this.reads; this.feeds = false; } if (now & BUTTON.feed) { this.feeds = !this.feeds; this.reads = false; } if (now & BUTTON.buds && !(this.earFor > 0)) this.earFor = EAR;
    if (now & BUTTON.flick) this.posts++; if (now & BUTTON.like) this.likes++;
    if (begun) this.rides += dt;
    // The glass goes up, she draws, it comes down
    this.sipFor = Math.max(0, this.sipFor - dt); this.sip = toward(this.sip, this.sipFor > 0 ? 1 : 0, dt / ARM); if (this.sip > 0.97 && this.level > 0) { const d = Math.min(this.level, DRINKS * dt); this.level -= d; this.drunk += d; } if (this.level < 0.004) this.level = 0;
    // One free hand: what it holds goes away before it takes the next thing, also to see to her ears
    const was = this.earFor; this.earFor = this.earFor > 0 ? Math.max(0, this.earFor - (Math.max(this.read, this.feed) < 0.35 ? dt : 0)) : 0; if (was > EAR * 0.45 && this.earFor <= EAR * 0.45) this.buds = !this.buds;
    const free = !(this.earFor > 0), up = dt / OUT; this.ear = toward(this.ear, this.earFor > 0.35 && Math.max(this.read, this.feed) < 0.35 ? 1 : 0, dt / 0.42); this.read = toward(this.read, this.reads && free && this.feed < 0.05 ? 1 : 0, up); this.feed = toward(this.feed, this.feeds && free && this.read < 0.05 ? 1 : 0, up);
    if (this.read > 0.95) { this.pageFor += dt; if (this.pageFor > 6.5) { this.pageFor = 0; this.page++; } }
    // The drink swings, and runs over
    this.spill = 0; if (!vel) return; const w = this.v, f = 1 - Math.exp(-dt / 0.04); if (this.known && dt > 0) { this.ax += (clamp((vel[0] - w[0]) / dt, -60, 60) - this.ax) * f; this.ay += (clamp((vel[1] - w[1]) / dt, -60, 60) - this.ay) * f; this.az += (clamp((vel[2] - w[2]) / dt, -60, 60) - this.az) * f; } this.known = true; for (let i = 0; i < 3; i++) w[i] = vel[i];
    const g = Math.max(4, 9.81 + SOAKS * this.ay), s = SWING * SWING, tx = -SOAKS * this.ax / g, tz = -SOAKS * this.az / g; this.vx += (s * (tx - this.sx) - 2 * LOOSE * SWING * this.vx) * dt; this.vz += (s * (tz - this.sz) - 2 * LOOSE * SWING * this.vz) * dt; this.sx = clamp(this.sx + this.vx * dt, -0.7, 0.7); this.sz = clamp(this.sz + this.vz * dt, -0.7, 0.7);
    const rise = Math.hypot(this.sx, this.sz) * WIDE - (RIM - height(this.level)); if (rise > 0 && this.level > 0 && begun) { const d = Math.min(this.level, 14 * rise * dt); this.level -= d; this.spilt += d; this.spill = clamp(14 * rise, 0, 1); }
  }
  write(r: { hers?: number[] | null }) { const h = r.hers ||= new Array(HERS).fill(0); h[0] = ease(this.sip); h[1] = this.level; h[2] = this.sx; h[3] = this.sz; h[4] = ease(this.read); h[5] = ease(this.feed); h[6] = +this.buds; h[7] = ease(this.ear); h[8] = this.page + (this.read > 0.95 ? Math.max(0, this.pageFor - 6.1) / 0.4 : 0); h[9] = this.posts; h[10] = this.spill; h[11] = this.likes; return h; }
}
// gone: what the sea took when he fell
export interface Hers extends Record<'last' | 'level' | 'sipFor' | 'sipped' | 'drunk' | 'spilt' | 'sip' | 'read' | 'feed' | 'ear' | 'earFor' | 'page' | 'pageFor' | 'posts' | 'likes' | 'sx' | 'sz' | 'vx' | 'vz' | 'ax' | 'ay' | 'az' | 'spill' | 'rides', number> { v: number[]; reads: boolean; feeds: boolean; buds: boolean; lost: boolean; known: boolean; gone?: { read: boolean; feed: boolean; buds: boolean } }
