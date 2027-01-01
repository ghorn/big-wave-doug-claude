// The craft one can take out in craft.html, each behind files of its own that are fetched only when it is chosen. A new one is one line here.
// name, line: as on its card. make: the physics, a class as run.js says; look: how it is drawn, a function (engine, rider, craft) as in efoil-look.js. gauges: what stands below the speed: [key of info, unit, how it is written]. wind: she sails, so the arrow of the wind, its streaks and the wind dial of the ride are there too. tips: what to do that the pads and the round button do not say, when mode first becomes so; waves: in place of the first of them, once, as the second outing at a break begins
const watts = v => (v / 1000).toFixed(1), share = v => Math.round(100 * v);
export const CRAFTS = {
  efoil: { name: 'E-foil', foils: true, line: 'A foil board with a motor. No wave needed', make: () => import('./efoil.js').then(m => m.EFoilCraft), look: () => import('./efoil-look.js').then(m => m.createLook), gauges: [['watts', 'kW', watts], ['battery', '% battery', share]],
    tips: { waves: 'Through the breakers go slowly, with the board on the water.', prone: 'Lift to hold power. Tap for one knee, then tap to stand.', stand: 'Ease off to settle. A sudden cut drops the nose.' } },
  ski: { name: 'Jet ski', line: 'Drive it yourself. It steers only while the pump pushes', make: () => import('./ski.js').then(m => m.SkiCraft), look: () => import('./ski-look.js').then(m => m.createLook), gauges: [['rpm', 'rpm', v => 100 * Math.round(v / 100)], ['load', 'g', v => v.toFixed(1)]],
    tips: { drive: 'It steers only with gas.' } },
  kayak: { surfs: true, name: 'Surf kayak', line: 'Paddle for the wave, edge with the hips, roll up again', make: () => import('./kayak.js').then(m => m.KayakCraft), look: () => import('./kayak-look.js').then(m => m.createLook), gauges: [['pull', 'N', v => Math.round(v)], ['breath', '% air', share]],
    tips: { wave: 'A wave is coming. Paddle: left thumb up!', open: 'Paddle in a little sideways, toward the open side of the wave.', sit: 'Left thumb to one side: he holds the blade there. That turns the kayak, and slows it.' } },
  sail: { name: 'Sailing dinghy', line: 'One sail, one sheet, one tiller, and your weight', wind: 13, make: () => import('./dinghy.js').then(m => m.DinghyCraft), look: () => import('./dinghy-look.js').then(m => m.createLook), gauges: [['knots', 'knots', v => v.toFixed(1)], ['heel', 'degrees over', v => Math.round(Math.abs(57.3 * v))]],
    tips: { irons: 'Her bow is in the wind and she stops. Let the sail out and keep steering to one side.', tight: 'The sail is in too far. Let it out until she goes.', sail: 'Pull the sail in a little, not all the way. Not straight into the wind.' } },
  foiler: { name: 'Foiling dinghy', foils: true, line: 'From ten knots of wind on she flies, on two foils', wind: 13, make: () => import('./foiler.js').then(m => m.FoilerCraft), look: () => import('./foiler-look.js').then(m => m.createLook), gauges: [['knots', 'knots', v => v.toFixed(1)]],
    tips: { irons: 'Her bow is in the wind and she stops. Let the sail out and keep steering to one side.', tight: 'The sail is in too far. Let it out until she goes.', dumped: 'Sail out only a little: she tips to windward.', sail: 'Across the wind, weight back, until she lifts.' } },
  skiff: { name: 'Racing skiff', line: 'Two of them, three sails, one on the wire', wind: 13, crew: 2, make: () => import('./skiff.js').then(m => m.SkiffCraft), look: () => import('./skiff-look.js').then(m => m.createLook), gauges: [['knots', 'knots', v => v.toFixed(1)], ['heel', 'degrees over', v => Math.round(Math.abs(57.3 * v))]],
    tips: { irons: 'Her bow is in the wind and she stops. Let the sail out and keep steering to one side.', tight: 'The sail is in too far. Let it out until she goes.', sail: 'Turn away from the wind, and the big front sail goes up.' } },
  cat: { name: 'Racing catamaran', line: 'Two hulls, one of them in the air', wind: 13, make: () => import('./cat.js').then(m => m.CatCraft), look: () => import('./cat-look.js').then(m => m.createLook), gauges: [['knots', 'knots', v => v.toFixed(1)], ['heel', 'degrees over', v => Math.round(Math.abs(57.3 * v))]],
    tips: { irons: 'Her bow is in the wind and she stops. Let the sail out and keep steering to one side.', tight: 'The sail is in too far. Let it out until she goes.', sail: 'Hull too high: let the sail out. Bows under: weight back.', turned: 'Upside down. Left thumb to one side: they stand out on that hull and tip her over.' } },
};
export const FALLS = { shore: 'He ran aground.', water: 'He is in the water.', turtle: 'She stayed upside down.' }; // what ends an outing besides the falls of the ride (REASONS)
// The same ending for the card, its spoken text, the picture and the film.
// An outing has no judged wave finish. A pause has no ending to report.
export function outingLines({ over, craft }, reasons, remote) {
  if (!over) return [];
  const why = FALLS[over] || craft.reasons?.[over] || reasons[over] || 'The ride is over.';
  return !remote && craft.lesson ? [why, craft.lesson] : [why];
}
// What he is doing, in a word for the numbers of the instruments; undefined where the words of the ride hold (an e-foil)
const WORDS = { irons: 'bow in the wind', tight: 'sail too far in', turned: 'upside down', over: 'upside down', right: 'righting her', climb: 'climbing aboard', swim: 'in the water', sail: 'sailing', drive: 'driving', sit: 'gliding' };
export const wordOf = (mode, advice, I) => mode === 'sail' && (I.height) > 0.05 ? 'on the foils' : mode === 'drive' && (I.air) > 0.15 ? 'in the air' : mode === 'sit' && (I.pull) > 5 ? 'paddling' : WORDS[advice || ''] || WORDS[mode];
