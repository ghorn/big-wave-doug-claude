// Natural breaks offer twenty sizes. Only distance along the track is
// logarithmic. Save the same multiples as before, including the usual 1.
// Open water is a different control in metres and can include zero.
import { RANGE } from './places.js';
import { at, place } from './ditch.js';
const [from,to,step] = RANGE.size;
const dial = { name:'Wave size', from, to, first:1, bent:true };
const tick = value => Math.round((value-from)/step);
const choice = i => +(from+Math.max(0,Math.min(tick(to),i))*step).toFixed(2);
export const position = size => place(dial, choice(tick(size)));
export const sizeAt = u => choice(tick(at(dial,u)));

export function waveSize(slider, out, say) {
  const doc = slider.ownerDocument, marks = doc.createElement('span');
  marks.className = 'height-ticks';
  marks.setAttribute('aria-hidden','true');
  for (let i=0;i<=tick(to);i++) {
    const mark = doc.createElement('span'), v = choice(i);
    mark.style.left = 100*position(v)+'%';
    if (v===from || v===.75 || v===dial.first || v===to) mark.textContent = Math.round(v*100)+'%';
    marks.append(mark);
  }
  slider.after(marks);
  let swell = false;
  function read() { return swell ? +slider.value : sizeAt(+slider.value); }
  function show() {
    const v = read(), words = say(v);
    out.textContent = words;
    if (swell) slider.removeAttribute('aria-valuetext');
    else slider.setAttribute('aria-valuetext', [Math.round(100*v)+'%', words].filter((t,i,a)=>a.indexOf(t)===i).join(', '));
  }
  slider.addEventListener('keydown', e => {
    if (swell || !['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    const next = choice(tick(read()) + (e.key==='ArrowUp'||e.key==='ArrowRight' ? 1 : -1));
    if (next === read()) return;
    slider.value = String(position(next));
    slider.dispatchEvent(new Event('input',{bubbles:true}));
    slider.dispatchEvent(new Event('change',{bubbles:true}));
  });
  return {
    set(sea, value) {
      swell = sea;
      marks.hidden = sea;
      const [min,max,step] = sea ? RANGE.swell : [0,1,'any'];
      slider.min = String(min); slider.max = String(max); slider.step = String(step);
      slider.value = String(sea ? value : position(value));
      show();
    },
    input() {
      const v = read();
      if (!swell) slider.value = String(position(v));
      show();
      return v;
    },
    show
  };
}
