// The craft one can take out in craft.html, each behind files of its own that are fetched only when it is chosen. A new one is one line here.
// name, line: as on its card. make: the physics, a class as run.js says; look: how it is drawn, a function (engine, rider, craft) as in efoil-look.js. gauges: what the panel shows beside the speed: [key of info, unit, how it is written]. tips: said while mode is so, for the first rides
const watts = v => (v / 1000).toFixed(1), share = v => Math.round(100 * v);
export const CRAFTS = {
  efoil: { name: 'E-foil', line: 'A foil board with a motor. No wave needed', make: () => import('./efoil.js').then(m => m.EFoilCraft), look: () => import('./efoil-look.js').then(m => m.createLook), gauges: [['watts', 'kW', watts], ['battery', '% battery', share]],
    tips: { prone: 'Lie on the board and give it power. From about 20 km/h he can stand up.', kneel: 'Halfway up', stand: 'Balance with the other thumb. Power off lets him down softly.', swim: 'He swims back to the board' } },
};
export const FALLS = { shore: 'He ran aground.', water: 'He is in the water.' }; // what ends an outing besides the falls of the ride (REASONS)
