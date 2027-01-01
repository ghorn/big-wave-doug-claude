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
    const turns = 2 * Math.PI, mass = turns * m.I, gain = m.Q / (0.06 * m.top);
    const q = rho * D4 * m.D * m.KQ, wind = v / (m.D * m.J1), push = v / (m.D * m.J0);
    const lift = rho * D4 * m.KT, beta = m.D * m.J0 / Math.max(.1, v);
    const drag = .5 * rho * m.idle * U * Math.abs(U), available = drag * v / turns;
    const u = clamp(trigger, 0, 1), want = u * m.top, capacity = m.Wh * 3600;
    const forecast = ahead !== undefined, duration = ahead ?? dt, N = 4;
    const steps = forecast && dt > 0 && Number.isFinite(duration) ? Math.ceil(duration / dt) : 1;
    let n = this.n, used = this.used, T = 0;
    for (let k = 0; k < steps; k++) {
      const span = forecast ? Math.min(dt, duration - k * dt) : dt, h = span / N;
      if (!(h > 0)) break;
      const inertial = 2 * mass / h;
      let P = 0;
      for (let i = 0; i < N; i++) {
        // Work at the midpoint shaft speed. Then the applied torque times
        // angle turned pays for the exact change in rotor kinetic energy.
        const budget = Math.max(0, (capacity - used) * m.eta / h);
        const allowed = Math.min(m.W, budget) / turns;
        let x = n, torque = 0;
        for (let j = 0; j < 32; j++) {
          const demand = u > .02 ? clamp(gain * (want - x), 0, m.Q) : 0;
          const atPower = demand * x > allowed;
          torque = allowed > 0 ? (atPower ? allowed / x : demand) : 0;
          const regulator = !torque ? 0 : atPower ? torque / x : demand < m.Q ? gain : 0;
          // Outside the driven range the linear open-water torque fit can
          // spin the shaft faster than the drag of the blades can pay for.
          // Bound water-to-shaft work by incoming drag work before bearings.
          const screw = q * x * (x - wind);
          const floor = screw < 0 ? -available * Math.max(0, 1 - beta * x) / x : 0;
          const load = Math.max(screw, floor) + .05 * Math.min(1, x);
          const residual = inertial * (x - n) + load - torque;
          if (Math.abs(residual) < 1e-11) break;
          const slope = (screw < floor ? available / (x * x) : q * (2 * x - wind)) + (x < 1 ? .05 : 0);
          // With almost no charge a Newton step across the power limit
          // can bounce back to zero. Halve the iterate at most on descent.
          x = Math.max(n / 2, x / 2, x - residual / (inertial + slope + regulator));
        }
        n = 2 * x - n;
        const shaft = Math.min(turns * torque * x, m.W, budget);
        used = Math.min(capacity, used + shaft * h / m.eta);
        P += shaft / N;
        if (!forecast) T += (lift * Math.max(0, x * (x - push)) - drag * Math.max(0, 1 - beta * x)) / N;
      }
      if (!forecast) { this.used = used; this.watts = P / m.eta; this.wet = wet; this.n = n; }
    }
    if (forecast) return lift * Math.max(0, n * (n - push)) - drag * Math.max(0, 1 - beta * n);
    return this.thrust = T;
  }
}
