// Debug only. Sample in the standing reflex tap, before Vr or R advances.
// Use feel()/followCircle()'s SHEET.u (span mean when fitted, centre
// otherwise) at the step start. sheetFlow describes the boundary.
import { faceTurn, lay, swing } from './parts.js';

export const COURSE = 'fr.course', DRIFT = 'fr.drift';
export const courseKeys = ['nx','ny','nz','tx','ty','tz','slip','bank','speed'];
// Keep the course columns first for existing direction readers.
export const travelKeys = [...courseKeys,'throughX','throughY','flowX','flowY'];
export const courseView = set => set === 'ride' || set === 'scene' || set === 'all';
const D = 180/Math.PI;

// Preserve old saved and film filters. Only an explicit positive entry
// switches these inspection rows on. Keep the other filters unchanged.
export const responseView = set => courseView(set) || set === 'feet';
const optional = id => id === COURSE || id === DRIFT || id.startsWith('release.') || id.startsWith('mass.') || id.startsWith('twist.') || id.startsWith('pump.') || id.startsWith('motion.') || id==='loop.pass';
export const enabled = (off, id) =>
  optional(id) ? off.has('+'+id) : !off.has(id);
export function enable(off, id, on) {
  if (optional(id)) off.delete(id);
  const key = optional(id) ? '+'+id : id;
  if (optional(id) ? on : !on) off.add(key);
  else off.delete(key);
}

export function sampleCourse(r, out) {
  return sampleTravel(r,out) && Number.isFinite(out[6]);
}

// Only the direction needs a minimum speed. The velocity triangle is
// meaningful when the rider is drifting with the water or holding still.
export function sampleTravel(r, out) {
  const { sense } = r.frame, { R, sheet, Vr } = r;
  if (r.kind !== 'surf' || r.foil || r.mode !== 'stand' || r.tow ||
      r.dry || !(r.hull.wetted > 0) || !sense.ready) return false;
  // lay() can retain an old direction if the nose has no projection.
  const l = Math.hypot(sheet[0],sheet[1],sheet[2]);
  if (!(l > 1e-6 && Math.hypot(sheet[1],sheet[2]) > 1e-6*l)) return false;
  // Instantaneous contact surface. Use the actual projected nose even
  // when the rider or the local flow has a large sideways velocity.
  const { n:outward, t:sx, b:sy } = sense.contact;
  const a = r.pa[r.SHEET].u, z = r.pb[r.SHEET].u, f = r.n % r.every / r.every;
  let along = 0, across = 0, up = 0, right = 0, flowX = 0, flowY = 0;
  for (let i=0; i<3; i++) {
    const u = a[i] + f*(z[i]-a[i]);
    const v = Vr[i] - u;
    flowX += u*sx[i];
    flowY += u*sy[i];
    const deckUp=R[3*i+1]; // −b_z
    along += v*sx[i];
    across += v*sy[i];
    up += deckUp*outward[i];
    right += deckUp*sy[i];
    out[i] = outward[i];
    out[i+3] = sx[i];
  }
  const speed = Math.hypot(along,across);
  if (!Number.isFinite(speed) || !Number.isFinite(flowX) || !Number.isFinite(flowY)) return false;
  const heading = speed >= 0.5 && Math.hypot(up,right) > 1e-6;
  out[6] = heading ? D*Math.atan2(across,along) : NaN;
  out[7] = heading ? D*Math.atan2(right,up) : NaN;
  out[8] = heading ? speed : NaN;
  if (out.length >= travelKeys.length) {
    out[9] = along;
    out[10] = across;
    out[11] = flowX;
    out[12] = flowY;
  }
  return true;
}

// Restore the instantaneous, unrolled frame from this scope row. The
// existing white axes follow the smoothed face and can differ from this one.
function reading(S, i) {
  const v = name => S.v(i, COURSE+'.'+name);
  const slip = v('slip'), bank = v('bank');
  if (!Number.isFinite(slip) || !Number.isFinite(bank)) return null;
  const F = lay([v('nx'),v('ny'),v('nz')],[v('tx'),v('ty'),v('tz')]);
  return { F, slip, bank, travel:lay(F.n,swing(F,slip/D)) };
}

export function courseAt(S, i, hz) {
  const current = reading(S,i);
  if (!current) return null;
  // Transport successive headings. A changing slip angle alone cannot
  // tell whether the rider or just the board changed direction.
  let after = current.travel, change = 0;
  for (let j=1; j<=Math.round(.1*hz); j++) {
    const before = reading(S,i-j)?.travel;
    if (!before) { change = NaN; break; }
    change += D*faceTurn(before.n,before.t,after);
    after = before;
  }
  return { ...current, change };
}
