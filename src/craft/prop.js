// A propeller and its electric motor, for the e-foil. Thrust and torque follow the usual open-water lines KT(J) and KQ(J) of a three-bladed screw; the motor gives torque up to a limit and power up to a limit, and runs up to a speed that the trigger sets.
//   const m = new Motor(MOTORS.efoil); m.step(dt, trigger 0..1, U, wet 0..1, air 0..1) -> thrust in N along the shaft. docs/VEHICLES.md has the sources.
import { RHO, clamp } from '../ride/math.js';
// D: m; KT, KQ: at standstill; J0, J1: advance at which thrust and torque are gone (straight lines between, as for a pitch about equal to the diameter); top: turns per s without load at full trigger; Q: N m, W: watts at the shaft; I: kg m2 of rotor, screw and the water in it; Wh: battery; eta: battery to shaft; idle: drag area of a screw that stands still or is dragged along, m2
export const MOTORS = { efoil: { D: 0.15, KT: 0.46, KQ: 0.079, J0: 1.27, J1: 1.38, top: 78, Q: 10.5, W: 4000, I: 0.004, Wh: 2000, eta: 0.85, idle: 0.0011 } };
export class Motor {
  constructor(m) { this.m = m; this.reset(); }
  reset() { this.n = 0; this.used = 0; this.thrust = this.watts = this.wet = 0; }
  // U: speed of the water into the screw, m/s. The screw turns forward only (a freewheel: with the trigger off it is dragged round and only costs the drag of its blades).
  // With an explicit horizon, return endpoint thrust at fixed inflow and command.
  // Work on local shaft and charge state, even for a zero horizon. Without a
  // horizon, apply the ordinary four substeps and return the mean drive less drag.
  step(dt, trigger, U, wet, air = 0, ahead) {
    const m = this.m, rho = RHO * wet * (1 - air), D4 = m.D ** 4, v = Math.max(0, U);
    const q = rho * D4 * m.D * m.KQ, g = 2 * Math.PI * m.I, gain = m.Q / (0.06 * m.top);
    const forecast = ahead !== undefined, duration = ahead ?? dt, N = 4;
    const steps = forecast && dt > 0 && Number.isFinite(duration) ? Math.ceil(duration / dt) : 1;
    let n = this.n, used = this.used, T = 0;
    // A single linearization across the torque ceiling jumps when the
    // speed regulator saturates. Re-evaluate its limits on each shaft step.
    for (let k = 0; k < steps; k++) {
      const span = forecast ? Math.min(dt, duration - k * dt) : dt, h = span / N;
      const u = used < m.Wh * 3600 ? clamp(trigger, 0, 1) : 0, want = u * m.top;
      let P = 0;
      for (let i = 0; i < N; i++) {
        const w = 2 * Math.PI * n, most = Math.min(m.Q, m.W / Math.max(w, 1));
        const Qm = u > 0.02 ? clamp(gain * (want - n), 0, most) : 0;
        const load = q * (n * n - n * v / (m.D * m.J1)) + 0.05 * Math.min(1, n);
        // Preserve the drive's existing numerical damping in both paths.
        const slope = q * (2 * n + v / (m.D * m.J1)) + (Qm < most ? gain : 0);
        n = Math.max(0, n + h * (Qm - load) / (g + h * slope));
        P += Qm * 2 * Math.PI * n / N;
        if (!forecast) T += rho * D4 * m.KT * Math.max(0, n * n - n * v / (m.D * m.J0)) / N;
      }
      used += P / m.eta * span;
      if (!forecast) { this.used = used; this.watts = P / m.eta; this.wet = wet; this.n = n; }
    }
    const still = 1 - clamp(n * m.D * m.J0 / Math.max(0.1, v), 0, 1);
    const drag = 0.5 * rho * m.idle * still * U * Math.abs(U);
    if (forecast) return rho * D4 * m.KT * Math.max(0, n * n - n * v / (m.D * m.J0)) - drag;
    return this.thrust = T - drag;
  }
}
