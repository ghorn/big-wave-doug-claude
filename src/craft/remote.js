// Only the e-foil has a remote. Balance still takes the ordinary pad path.
// The run records the actual setting and the two stand deeds, so replay needs no remote.
import { Thumbs, KEYS, lever } from '../input/touch.js';

export class EFoilRemote extends Thumbs {
  setting = 0;
  cut = false;
  rises = [];
  buttonWasDown = true;
  stickReady = false;
  usingStick = false;

  // Take every accepted bar sample, even down and up between the same two ticks.
  // The last release coordinate matters when a fast slide ends below the strip.
  apply(s) {
    const a = this.a[this.bars[0] ? 0 : 1], mine = a.id === s.id;
    super.apply(s);
    if (this.cut || !a.bar) return;
    if (mine && s.type === 'cancel') this.setting = 0;
    else if (mine && s.type === 'up') this.setting = lever(s.y, a.bar);
    else if (a.id === s.id) this.setting = a.m[1].v;
  }

  // listen calls this only on a fresh keydown, including taps shorter than a tick.
  keyDown(code) {
    if (this.cut) return;
    if (code === 'Space' || code === 'Enter') return this.rise(code);
    const i = this.bars[0] ? 0 : 1;
    if (this.a[i].on) return;
    if (code === KEYS[i][2]) this.setting = this.half ? 0.5 : 1;
    if (code === KEYS[i][3]) this.setting = 0;
  }

  read(t, dt = 0) {
    const ends = super.read(t, dt), i = this.bars[0] ? 0 : 1, power = ends[i];
    const stick = this.pad[i][1];
    if (!stick) this.stickReady = true;
    if (!this.cut && !this.a[i].on) {
      if (this.keys.has(KEYS[i][3])) this.setting = 0;
      else if (this.keys.has(KEYS[i][2])) this.setting = this.half ? 0.5 : 1;
      else if (this.stickReady && (stick || this.usingStick)) this.setting = Math.max(0, stick);
    }
    this.usingStick = this.stickReady && !!stick && !this.a[i].on;
    power.y = this.cut ? 0 : this.setting;
    power.on = !this.cut && (this.a[i].on || this.keys.has(KEYS[i][2]) || this.keys.has(KEYS[i][3]) || this.usingStick);
    if (this.button && !this.buttonWasDown) this.rise('pad');
    this.buttonWasDown = this.button;
    return ends;
  }

  rise(source) {
    if (!this.cut && this.rises.length < 2) this.rises.push(source);
  }
  cancelRise(id) {
    const i = this.rises.lastIndexOf(id);
    if (i >= 0) this.rises.splice(i, 1);
  }
  // Press still handles bail, lie and sit. Stand uses individual presses, never a held bit.
  next(offered, ordinary) {
    if (!this.cut && offered === 'stand' && ordinary !== 'bail') return this.rises.shift() !== undefined ? 'stand' : null;
    this.rises.length = 0;
    return this.cut ? null : ordinary;
  }

  drop(t = this.t) {
    this.queue.length = 0;
    super.drop(t);
    this.setting = 0;
    this.rises.length = 0;
    this.buttonWasDown = true;
    this.stickReady = this.usingStick = false;
    // A previous power thumb must not become a balance input when hands change.
    for (const a of this.a) a.left.fill(0);
    for (const k of this.key) k.fill(0);
    for (const e of this.out) { e.x = e.y = 0; e.on = false; }
  }
  // Manual pause freezes the setting. Interruption (blur, rotation, page hide)
  // goes through drop() directly and leaves it off.
  pause(now) {
    // A slide to Off may be waiting behind a slow frame when Pause is touched.
    if (now !== undefined) this.read(now);
    const setting = this.setting;
    this.drop();
    this.setting = setting;
  }
  disarm() {
    if (!this.cut) this.drop();
    this.cut = true;
  }
  begin() {
    this.drop();
    this.cut = this.dropped = false;
  }
}
