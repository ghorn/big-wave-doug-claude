// A propeller and its electric motor, for the e-foil. Thrust and torque follow the usual open-water lines KT(J) and KQ(J) of a three-bladed screw; the motor gives torque up to a limit and power up to a limit, and runs up to a speed that the trigger sets.
//   const m = new Motor(MOTORS.efoil); m.step(dt, trigger 0..1, U, wet 0..1, air 0..1) -> thrust in N along the shaft. docs/VEHICLES.md has the sources.
import { RHO, clamp } from '../ride/math.js';
// D: m; KT, KQ: at standstill; J0, J1: advance at which thrust and torque are gone (straight lines between, as for a pitch about equal to the diameter); top: turns per s without load at full trigger; Q: N m, W: watts at the shaft; I: kg m2 of rotor, screw and the water in it; Wh: battery; eta: battery to shaft; cd: drag area of a screw that stands still or is dragged along, m2
export const MOTORS = { efoil: { D: 0.15, KT: 0.46, KQ: 0.079, J0: 1.27, J1: 1.38, top: 78, Q: 10.5, W: 4000, I: 0.004, Wh: 2000, eta: 0.85, idle: 0.0011 } };
export class Motor {
  constructor(m) { this.m = m; this.reset(); }
  reset() { this.n = 0; this.used = 0; this.thrust = this.watts = this.wet = 0; }
  // U: speed of the water into the screw, m/s. The screw turns forward only (a freewheel: with the trigger off it is dragged round and only costs the drag of its blades).
  step(dt, trigger, U, wet, air = 0, ahead = 0) {
    const m = this.m, u = this.used < m.Wh * 3600 ? clamp(trigger, 0, 1) : 0, rho = RHO * wet * (1 - air), D4 = m.D ** 4, v = Math.max(0, U), N = 4, h = dt / N; let T = 0, P = 0;
    for (let i = 0; i < N; i++) { const n = this.n, w = 2 * Math.PI * n, q = rho * D4 * m.D * m.KQ, g = 2 * Math.PI * m.I; // torque of the water: q (n^2 - n v / (D J1)); solved for the new n with its own slope, so that it never swings
      const want = u * m.top, gain = m.Q / (0.06 * m.top), most = Math.min(m.Q, m.W / Math.max(w, 1)), Qm = u > 0.02 ? clamp(gain * (want - n), 0, most) : 0, load = q * (n * n - n * v / (m.D * m.J1)) + 0.05 * Math.min(1, n), slope = q * (2 * n + v / (m.D * m.J1)) + (Qm < most ? gain : 0);
      // One linearized shaft step with this command and frozen inflow. Read only.
      if (ahead > 0) {
        const nn = Math.max(0, n + ahead * (Qm - load) / (g + ahead * slope)), still = 1 - clamp(nn * m.D * m.J0 / Math.max(0.1, v), 0, 1);
        return rho * D4 * m.KT * Math.max(0, nn * nn - nn * v / (m.D * m.J0)) - 0.5 * rho * m.idle * still * U * Math.abs(U);
      }
      this.n = Math.max(0, n + h * (Qm - load) / (g + h * slope)); P += Qm * 2 * Math.PI * this.n / N; T += rho * D4 * m.KT * Math.max(0, this.n * this.n - this.n * v / (m.D * m.J0)) / N; }
    this.used += P / m.eta * dt; this.watts = P / m.eta; this.wet = wet; const still = 1 - clamp(this.n * m.D * m.J0 / Math.max(0.1, v), 0, 1); return this.thrust = T - 0.5 * rho * m.idle * still * U * Math.abs(U);
  }
}
