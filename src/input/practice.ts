// Lets the ride of src/ride/ run on the test page's own plain water (src/input/tasks.js), which answers like WaveField.contact(). The page hands in createRide, so nothing under src/ imports src/ride/.
const TURN = 0.02;
import type { Sea } from './tasks.js';
import type { Options, Ride } from './run.js';
// What src/ride/ asks the water for: see src/ride/ocean.js. brief: without the acceleration
interface Found { d: number; x: number; y: number; z: number; nx: number; ny: number; nz: number; u: number; v: number; w: number; ax: number; ay: number; az: number; air: number; rough: number; wet: boolean; brief?: boolean }
export function practiceSea(ocean: Sea) {
  const at = (x: number, y: number, z: number, t: number) => ocean.contact(x, y, z, t).surface;
  return {
    surface(x: number, y: number, z: number, t: number, hint: unknown, o: Found) { // the nearest point of the water: go to the foot of the perpendicular, twice
      let X = x, Z = z, s = at(X, y, Z, t); for (let i = 0; i < 2; i++) { const d = (x - X) * s.nx + (y - s.y) * s.ny + (z - Z) * s.nz; X = x - d * s.nx; Z = z - d * s.nz; s = at(X, y, Z, t); }
      o.d = (x - X) * s.nx + (y - s.y) * s.ny + (z - Z) * s.nz; o.x = x - o.d * s.nx; o.y = y - o.d * s.ny; o.z = z - o.d * s.nz; o.nx = s.nx; o.ny = s.ny; o.nz = s.nz; o.u = s.u; o.v = s.v; o.w = s.w; o.air = o.rough = o.ax = o.ay = o.az = 0;
      if (!o.brief) { const n = at(X + s.u * TURN, y, Z + s.w * TURN, t + TURN); o.ax = (n.u - s.u) / TURN; o.ay = (n.v - s.v) / TURN; o.az = (n.w - s.w) / TURN; } return o;
    },
    water(x: number, y: number, z: number, t: number, o: Found) { const s = at(x, y, z, t); o.d = (y - s.y) * s.ny; o.wet = o.d < 0; o.u = s.u; o.v = s.v; o.w = s.w; o.air = 0; return o; },
    bed: () => -40
  };
}
// createRide of src/ride/ made to fit Run: same options, on the practice water
export const practiceRide = (createRide: (o: Omit<Options, 'ocean'> & { ocean: ReturnType<typeof practiceSea> }) => Ride) => (o: Options): Ride => { const r = createRide({ ...o, ocean: practiceSea(o.ocean) }), reset = r.reset.bind(r); r.reset = (s = {}) => reset({ ...s, start: s.start === 'water' ? 'stand' : s.start }); return r; };
