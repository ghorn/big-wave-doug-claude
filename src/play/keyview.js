// The camera for inspecting one instant. It is applied only to the local
// display, after the recording, the sound and the controls have their frame.
import { createInspection } from './inspect.js';
import { GiveWay } from './giveway.js';
import { roomFor } from './title.js';

export function keyRoom(key, paused, W, H, width, height, other) {
  // Use the actual silhouette of the panel. In portrait the picture is
  // usually below the list. On a wide phone it is beside it.
  const blocks = [key, ...other];
  if (paused) blocks.push({ x: 0, y: 0, w: W, h: key.y });
  const free = roomFor(blocks.map(b=>({left:b.x, top:b.y, right:b.x+b.w, bottom:b.y+b.h})),W,H,.9);
  if (!free) return null;
  // The canvas can extend past the visible bottom edge on iOS.
  return free.map((v,i)=>v*(i%2 ? H/height : W/width));
}
export function createKeyView(body, work, paused) {
  const way = new GiveWay(), inspect = createInspection(body, e => {
    if (!paused() || document.hidden || body.matches('.options,.picking,.practising,.reading')) return false;
    if (!e) return true;
    const target = e.target;
    if (target.id === 'gl') return true;
    if (target.id !== 'atwork') return false;
    const hit = b => e.clientX >= b.x && e.clientX <= b.x+b.w && e.clientY >= b.y && e.clientY <= b.y+b.h;
    return !work.boxes.some(hit) && !work.boxes.marks?.some(hit);
  });
  let panel = null, room = null, size = '', still = false;
  function view(dt, cam, at, w, h, eyes) {
    const looked = inspect.view(dt,cam,at,w/h);
    if (eyes && looked === cam) { way.stop(); return cam; }
    const key = work.legend;
    const plan = work.plan;
    if (!key && paused() && plan?.still && plan.col && innerHeight >= innerWidth && plan.free.h > 0 && innerWidth < 600) {
      if (panel !== plan.col || size !== w+','+h) {
        panel = plan.col; size = w+','+h; still = true;
        const {x,y,w:width,h:height} = plan.free;
        // Most of the lean marks extend above the centre of mass.
        // Leave them a little more headroom on a short screen.
        const headroom = Math.min(height*.16, Math.max(0,innerWidth*.6-height)*.26);
        room = [x/w,(y+headroom)/h,(x+width)/w,(y+height)/h];
      }
    }
    else if (!key) panel = room = null;
    else if (key !== panel || still !== paused() || size !== w+','+h) {
      panel = key; size = w+','+h; still = paused();
      const { col, room: place } = work.plan || {};
      const extra = (place?.fixed || []).filter(p=>p.pad);
      if (col) extra.push(col);
      const clear = keyRoom(key,still,innerWidth,innerHeight,w,h,[]);
      room = keyRoom(key,still,innerWidth,innerHeight,w,h,extra);
      // Never sacrifice most of the picture to a narrow gap between plots.
      if (!room || room[2]-room[0]<.28 || room[3]-room[1]<.28) room=clear;
    }
    return way.view(dt,looked,at,room,w/h,true);
  }
  return { view, get moving(){ return inspect.moving; }, reset(){ inspect.reset(); way.stop(); panel = room = null; } };
}
