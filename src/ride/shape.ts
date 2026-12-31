// A ride has its final shape from its first reset on. The browser compiles the busy functions for the shape an object has: which properties, and which of them hold whole numbers, broken ones or nothing.
// When he let go of the tow rope the ride got five new properties and twenty old ones changed their kind, and all that was compiled for the old shape, some fifty functions, was thrown away in one frame and ran slowly for many more.
// Nothing here changes a value: each is put back as it was, and a property that comes later reads as undefined until then, as before.
const ready = (o: Record<string, unknown>) => { for (const k in o) { const v = o[k]; if (typeof v === 'number') { o[k] = 0.5; o[k] = v; } else if (v === null || v === undefined) { o[k] = 0.5; o[k] = o; o[k] = v; } } };
export function shape(r: import('./index.js').Ride) {
  if (r.shaped) return; r.shaped = true;
  // What the first steps, the first turn and the first fall add. By name: added by a computed key they would make the object a slow one
  r.slack = r.slack; r.planted = r.planted; r.free = r.free; r.I9 = r.I9; r.heft = r.heft; r.tiltF = r.tiltF; r.face = r.face; r.lie = r.lie; r.U = r.U; r.apart = r.apart; r.wise = r.wise; r.most = r.most; r.wished = r.wished; r.legRef = r.legRef; r.stop = r.stop; r.lawT = r.lawT; r.law = r.law; r.tipped = r.tipped; r.thick = r.thick; r.legDrag = r.legDrag;
  for (const o of [r, r.want, r.work, r.sea, r.turning, r.turning.show, r.hull, r.info, r.info.loads, r.info.forces, r.info.forces.hull, r.meter, r.foil, r.wing, r.arm, r.bad, r.K, r.tow]) if (o) ready(o as unknown as Record<string, unknown>);
}
