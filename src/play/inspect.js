import { aimAt } from '../life/plunge.js';
import { seenAt } from './giveway.js';

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const ease = t => t * t * (3 - 2 * t);
const CENTRE = 0.16, RETURN = 0.32; // seconds, on the clock that keeps going when the ride stops

export function createInspection(target, active) {
  const fingers = new Map();
  let yaw = 0, pitch = 0, zoom = 0, centred = 0, returning = 0, looking = false, changed = false, scale = 0;
  const release = () => {
    for (const [id, p] of fingers) {
      try { p.on.releasePointerCapture(id); } catch { /* the browser already let go */ }
    }
    fingers.clear();
    scale = 0;
  };
  const reset = () => {
    release();
    yaw = pitch = zoom = centred = returning = 0;
    looking = changed = false;
  };
  // A press belongs to the sheet, a plot or the picture for its whole life. An orbit may continue across a button.
  const accepts = e => !e.defaultPrevented &&
    !(e.target)?.closest?.('button, a, input, select, textarea, label, summary, [role="button"], [contenteditable], [data-no-ride]') && active(e);
  const move = distance => {
    zoom = clamp(zoom + distance, -8, 8);
    looking = changed = true;
  };
  target.addEventListener('pointerdown', e => {
    if (e.button !== 0 || fingers.size >= 2 || !accepts(e)) return;
    e.preventDefault();
    scale = 0;
    let on = e.target;
    try { on.setPointerCapture(e.pointerId); } catch {
      on = target;
      try { target.setPointerCapture(e.pointerId); } catch { /* the press ended already */ }
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, on, dragged: false });
  });
  target.addEventListener('pointermove', e => {
    const p = fingers.get(e.pointerId);
    if (!p) return;
    if (!active()) return release();
    e.preventDefault();
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (fingers.size === 2) {
      const [a, b] = fingers.values(), other = a === p ? b : a;
      const spread = (x, y) => Math.max(4, Math.hypot(x - other.x, y - other.y));
      move(Math.log(spread(p.x, p.y) / spread(e.clientX, e.clientY)));
    } else {
      if (!p.dragged && Math.hypot(dx, dy) < 3) return;
      const factor = Math.PI / Math.max(1, Math.min(target.clientWidth, target.clientHeight));
      yaw += dx * factor;
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); // take the short way back
      pitch += dy * factor;
      move(0);
    }
    p.x = e.clientX; p.y = e.clientY; p.dragged = true;
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    target.addEventListener(name, e => { if (fingers.delete(e.pointerId)) e.preventDefault(); });
  }
  target.addEventListener('wheel', e => {
    if (!accepts(e) || !Number.isFinite(e.deltaY) || !e.deltaY) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? target.clientHeight : 1;
    move(e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0015));
  }, { passive: false });
  // Safari sends a trackpad pinch as a gesture with a cumulative scale. Touch screens already have two pointers.
  for (const name of ['gesturestart', 'gesturechange', 'gestureend']) {
    target.addEventListener(name, event => {
      const e = event;
      if (name === 'gestureend') { scale = 0; return; }
      if (fingers.size || !(e.scale > 0) || !Number.isFinite(e.scale)) return;
      if (name === 'gesturestart') { if (!accepts(e)) return; }
      else if (scale && active()) move(Math.log(scale / e.scale));
      else return;
      e.preventDefault();
      scale = e.scale;
    }, { passive: false });
  }

  function view(dt, cam, focus, aspect) {
    if (!looking && !fingers.size && !scale) return cam;
    const paused = active();
    if (!paused) release();
    if (!looking) return cam;
    changed = false;
    dt = Math.max(0, dt);
    if (paused) {
      returning = 0;
      centred = Math.min(1, centred + dt / CENTRE);
    } else {
      // Fade only the changes made here, relative to the live camera as it moves on. Repausing can interrupt the glide.
      const was = ease(1 - returning);
      returning += dt / RETURN;
      if (returning >= 1) { reset(); return cam; }
      const k = ease(1 - returning) / was;
      yaw *= k; pitch *= k; zoom *= k; centred *= k;
    }
    const d = focus.map((x, i) => x - cam.eye[i]), eyes = Math.hypot(...d) < 1;
    // From his eyes, step back along his line of sight. Going back through his head would fill the picture with it.
    if (eyes && !paused) { reset(); return cam; }
    const from = eyes ? cam.target.map((x, i) => x - cam.eye[i]) : d;
    const length = eyes ? 4.5 : Math.hypot(...d);
    const azimuth = Math.atan2(-from[2], -from[0]) + yaw, elevation = eyes ? 0.24 : Math.atan2(-d[1], Math.hypot(d[0], d[2]));
    // Stay clear of the poles and the rider. Clamp the offsets themselves so reversing at a stop responds at once.
    pitch = clamp(pitch, Math.min(0, -1.48 - elevation), Math.max(0, 1.48 - elevation));
    zoom = clamp(zoom, Math.log((eyes ? 1.25 : 0.8) / length), Math.max(0, Math.log(120 / length)));
    const radius = length * Math.exp(zoom), flat = radius * Math.cos(elevation + pitch);
    const eye = [focus[0] + flat * Math.cos(azimuth), focus[1] + radius * Math.sin(elevation + pitch), focus[2] + flat * Math.sin(azimuth)];
    if (eyes || centred >= 1) return { ...cam, eye, target: [...focus] };
    // He can start off to one side. Ease his place in the picture independently of how far the eye has turned.
    const look = cam.target.map((x, i) => x - cam.eye[i]), p = seenAt(d, look, cam.fov, aspect, cam.roll);
    if (!p) return { ...cam, eye, target: [...focus] };
    const k = 1 - ease(centred), dir = aimAt(focus.map((x, i) => x - eye[i]), p[0] * k, p[1] * k, cam.fov, aspect, cam.roll);
    return { ...cam, eye, target: dir.map((x, i) => eye[i] + x * radius) };
  }
  return { view, reset, get moving() { return changed || fingers.size > 0 || scale > 0 || looking && (centred < 1 || returning > 0); } };
}
