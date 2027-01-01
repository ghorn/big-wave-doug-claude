// A weight pad and two independent, absolute sliders. Only commands() crosses
// from screen coordinates to the boat's original four recorded axes.
import { Thumbs, KEYS, HALF, STROKE, curve, uncurve, big } from '../input/touch.js';
import { clamp } from '../input/intent.js';
import { standing, sheetRate, pull } from './cleat.js';

export const KEY = { fast: 1.5 };
export function steers(end, keys, asks, dt, codes = KEYS[1]) {
  const L = keys.has(codes[0]), R = keys.has(codes[1]);
  if (!L && !R) return { ...end, on: false, x: 0 };
  const x = L && R ? asks - Math.sign(asks) * Math.min(Math.abs(asks), KEY.fast * dt) : clamp(asks + end.x * KEY.fast * dt);
  return { ...end, on: true, x };
}

const AXES = ['sheet', 'tiller'];
const edge = 17; // half a grip, CSS px
export class Helm extends Thumbs {
  boat;
  swapped = false;
  sheet = 0;
  tiller = 0;
  fingers = { sheet: null, tiller: null };
  changed = false;
  byRate = false;
  aboard = false;
  drift = [0, 0];
  constructor(size, boat) { super(size); this.boat = boat; }
  get side() { return this.swapped ? 0 : 1; }
  // Hit testing and drawing share one layout. Leave room for the camera column
  // on short screens, and for the notch, home indicator and opposite thumb.
  layout() {
    const { w, h, left = 0, right = 0, top = 0, bottom = 0 } = this.size(), p = this.places()[this.side];
    const tablet = big(w, h), width = Math.min(Math.max(tablet ? 204 : 150, 2 * p.r), (w - left - right - 36) / 2, 340);
    const x = clamp(p.x, left + width / 2 + 10, w - right - width / 2 - 10);
    const height = tablet ? 76 : 60, gap = tablet ? 14 : 10, half = height + gap / 2;
    const floor = h - bottom - 10 - half, ceiling = Math.max(top, 14) + (!tablet && w > h ? 118 : 0) + half;
    const y = Math.min(floor, Math.max(ceiling, p.y));
    return { x, width, height, sheet: y - (height + gap) / 2, tiller: y + (height + gap) / 2 };
  }

  begin() {
    this.drop();
    this.aboard = this.boat.does === 'sail';
    this.sheet = standing(this.boat.sheets);
    this.tiller = this.boat.asks;
    this.changed = this.byRate = false;
  }
  drop(t = this.t) {
    super.drop(t);
    this.fingers.sheet = this.fingers.tiller = null;
    this.drift.fill(0);
    // Swapping hands or pausing must not hand a fading weight input to a slider.
    for (const a of this.a) a.left.fill(0);
    for (const k of this.key) k.fill(0);
    for (const e of this.out) { e.x = e.y = 0; e.on = false; }
  }
  set(axis, v) {
    this[axis] = clamp(v);
    if (axis === 'tiller') this.changed = true;
    else this.byRate = false;
  }
  // The stage owns pointer capture. Route by id until up or cancellation,
  // including a complete tap or a final release coordinate between ticks.
  apply(s) {
    if (s.type !== 'down' && this.a.some(a => a.id === s.id)) return super.apply(s);
    const b = this.layout();
    let axis = AXES.find(k => this.fingers[k] === s.id);
    if (s.type === 'down') {
      if (axis || this.a.some(a => a.id === s.id)) return;
      if (Math.abs(s.x - b.x) <= b.width / 2) axis = AXES.find(k => Math.abs(s.y - b[k]) <= b.height / 2);
      if (!axis) {
        const W = this.places()[1 - this.side];
        if (Math.abs(s.x - W.x) < Math.abs(s.x - b.x)) super.apply(s);
        return;
      }
      if (!this.aboard || this.fingers[axis] !== null) return;
      this.fingers[axis] = s.id;
    }
    if (!axis) return;
    if (s.type !== 'cancel') {
      const dx = s.x - b.x, v = clamp(dx / (b.width / 2 - edge));
      this.set(axis, axis === 'sheet' ? v : Math.abs(dx) <= 8 ? 0 : curve(v));
    }
    if (s.type === 'up' || s.type === 'cancel') this.fingers[axis] = null;
  }
  commands(dt) {
    const i = this.side, weight = this.out[1-i], controls = this.out[i], c = this.boat;
    if (this.aboard !== (c.does === 'sail')) {
      this.aboard = c.does === 'sail';
      this.fingers.sheet = this.fingers.tiller = null;
      this.sheet = standing(c.sheets);
      this.tiller = c.asks;
      this.changed = this.byRate = false;
    }
    const codes = KEYS[i], stick = this.pad[i], down = j => +this.keys.has(codes[j]);
    // Each key pair gets the ordinary stroke and curve independently.
    for (let j = 0; j < 2; j++) {
      const goal = (down(2*j+1) - down(2*j)) * (j ? -1 : 1) * (this.half ? HALF : 1);
      this.drift[j] += clamp(goal - this.drift[j], -dt / STROKE, dt / STROKE);
    }
    const key = steers({ ...controls, x: curve(this.drift[0]) }, this.keys, c.asks, dt, codes);
    const turn = this.changed || this.fingers.tiller !== null;
    if (!turn && this.aboard && (stick[0] || key.on)) this.set('tiller', stick[0] || key.x);
    const steering = this.aboard && (turn || this.changed);
    this.changed = false;
    const rate = this.fingers.sheet === null && !!(stick[1] || down(2) || down(3));
    if (this.byRate || rate) this.sheet = standing(c.sheets);
    this.byRate = rate;
    const y = !this.aboard ? 0 : rate ? pull({ on: true, y: stick[1] || curve(this.drift[1]) }) : sheetRate(c, this.sheet, dt);
    controls.on = steering || rate || this.fingers.sheet !== null;
    controls.x = this.tiller;
    controls.y = this.sheet;
    // Only a tiller edit sets bit 2. With that bit clear the model retains
    // the physical tiller angle, including while weight and sheet move.
    return [{ on: weight.on || !!y, x: weight.x, y }, { on: steering, x: this.tiller, y: weight.y }];
  }

  mount(stage) {
    // Register before listen(), which treats a lost capture as an up. A lost
    // pointer has no usable release coordinate. Keep its last good location.
    stage.addEventListener('lostpointercapture', e => this.push('cancel', e.pointerId, 0, 0, this.t));
    const rows = AXES.map(axis => {
      const el = stage.appendChild(stage.ownerDocument.createElement('div')), sheet = axis === 'sheet';
      const label = sheet ? 'Sheet' : 'Tiller', left = sheet ? 'In' : 'Left', right = sheet ? 'Out' : 'Right';
      el.hidden = true;
      el.className = 'helm';
      el.id = axis + '-slider';
      el.tabIndex = 0;
      el.setAttribute('role', 'slider');
      el.setAttribute('aria-label', label);
      el.setAttribute('aria-orientation', 'horizontal');
      el.setAttribute('aria-valuemin', sheet ? '0' : '-100');
      el.setAttribute('aria-valuemax', '100');
      el.innerHTML = `<span>${left}</span><strong>${label}</strong><span>${right}</span><i><b></b><u></u></i>`;
      const a = el.firstElementChild, b = el.lastElementChild.previousElementSibling;
      el.onkeydown = e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const step = (e.shiftKey ? .01 : .05) * (sheet ? 2 : 1);
        const v = this[axis];
        const next = { ArrowLeft: v-step, ArrowDown: v-step, ArrowRight: v+step, ArrowUp: v+step,
          Home: -1, End: 1, PageDown: v-.2, PageUp: v+.2, '0': 0, ' ': 0 };
        if (!Object.hasOwn(next, e.key)) return;
        e.preventDefault(); e.stopPropagation();
        if (this.fingers[axis] === null) this.set(axis, Math.round(next[e.key] * 100) / 100);
      };
      let last = '', was = '', mark = '';
      return (on, box) => {
        if (el.hidden === on) el.hidden = !on;
        if (!on) return;
        const keys = this.by === 'keys', west = this.swapped;
        const layout = [box.x, box[axis], box.width, box.height, keys, west].join('/');
        if (last !== layout) {
          last = layout;
          el.style.left = box.x + 'px'; el.style.top = box[axis] + 'px';
          el.style.width = box.width + 'px'; el.style.height = box.height + 'px';
          el.style.setProperty('--edge', edge + 'px');
          const caps = sheet ? west ? ['S', 'W'] : ['↓', '↑'] : west ? ['A', 'D'] : ['←', '→'];
          a.textContent = keys ? caps[0] + ' ' + left : left;
          b.textContent = keys ? right + ' ' + caps[1] : right;
        }
        const v = this[axis], at = sheet ? standing(this.boat.sheets) : this.boat.rudder / this.boat.set.helm.most;
        const position = x => (50 + 50 * (sheet ? x : uncurve(x))).toFixed(2) + '%';
        const k = position(v), m = position(at);
        if (m !== mark) el.style.setProperty('--actual', mark = m);
        if (k !== was) {
          el.style.setProperty('--choice', was = k);
          const n = Math.round(sheet ? (v+1)*50 : v*100);
          el.setAttribute('aria-valuenow', String(n));
          el.setAttribute('aria-valuetext', sheet ? n + '% out' : n ? Math.abs(n) + '% ' + (n < 0 ? 'left' : 'right') : 'Straight');
        }
        el.classList.toggle('held', this.fingers[axis] !== null);
      };
    });
    return on => {
      const box = this.layout();
      for (const draw of rows) draw(on && this.boat.does === 'sail', box);
    };
  }
}
