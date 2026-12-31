// The ways each break breaks. The types come from surfers' and researchers' accounts (docs/KINDS.md). Nobody has published counts or lengths:
// every share and almost every number here is an estimate.
// share: part of all waves at swell angle -1, 0 and 1 of the slider; the first kind of each list takes what is left. big: how the share changes with wave size, as factors at 50% and 145%.
// set: 1 favours the big waves in the middle of a set, -1 the small ones at its ends, without changing the share overall.
// Ranges are drawn from evenly. size: times the size of the break. angle: peel angle in degrees at the break's usual setting. at: where it peaks, metres along the reef in the usual peel direction.
// out: metres nearer the beach than usual. reach: length of the breaking reef. fast: metres from the peak after which the reef line runs at after times its slope:
// a small after shuts the rest down almost at once, a large one turns a wall that went all at once back into a peeling shoulder.
// hollow: added to the Hollowness slider. limit: the furthest a slice may break, in clock units; the lip lands at about 1.2. wedge: share of the break's own peak height. dir: -1 runs the other way.
export const KINDS: Record<string, { swell: number[]; kinds: Kind[] }> = {
  teahupoo: { swell: [180, 210, 240], kinds: [
    { key: 'square', name: 'Square tube', angle: [30, 36] },
    { key: 'south', name: 'South wave', share: [0.55, 0.22, 0.06], size: [0.75, 0.95], angle: [43, 49], at: [-40, -25], reach: 140, hollow: [-0.45, -0.2] },
    { key: 'west', name: 'West bowl', share: [0.05, 0.17, 0.40], big: [0.2, 1.2], set: 1, size: [1.15, 1.4], angle: [28, 34], at: [20, 35], reach: 118, hollow: [0.25, 0.45] },
    { key: 'closeout', name: 'Too west: closeout', share: [0.02, 0.06, 0.20], size: [1, 1.25], angle: [5, 12], at: [0, 20], reach: 110, hollow: [0, 0.3] },
    { key: 'small', name: 'Small one between sets', share: [0.10, 0.07, 0.05], set: -1, size: [0.35, 0.55], angle: [42, 52], at: [-40, -10], reach: 110, hollow: [-0.4, -0.1] },
  ] },
  pipeline: { swell: [340, 310, 280], kinds: [
    { key: 'first', name: 'First Reef left', angle: [28, 48], fast: [130, 150], after: 0.12 },
    { key: 'backdoor', name: 'Backdoor right', share: [0.45, 0.30, 0.10], big: [1, 0.25], size: [0.7, 1], angle: [32, 38], at: [-20, -5], out: [-10, -4], reach: 95, fast: [95, 130], after: 0.12, hollow: [-0.1, 0.2], dir: -1 },
    { key: 'straight', name: 'Straight and too fast', share: [0.25, 0.14, 0.08], big: [0.8, 1.4], size: [0.8, 1.1], angle: [10, 18], at: [-15, 15], reach: 115 },
    { key: 'small', name: 'Small one between sets', share: [0.10, 0.09, 0.08], set: -1, size: [0.4, 0.6], angle: [40, 52], at: [-10, 15], reach: 120, hollow: [-0.35, -0.05] },
  ] },
  mavericks: { swell: [305, 287, 268], kinds: [
    // The angle of the ledge is an estimate, slower than before because of the survey: where the depth is 1.28 times the height of the wave, waves of 10 to 16 m peel at 53 to 61 degrees over the first 100 m. How the ridge bends them is left out (docs/SOURCES.md)
    { key: 'ledge', name: 'Ledge right', angle: [41, 47], at: [-25, 25], fast: [40, 60], after: 1.8 },
    { key: 'small', name: 'Smaller, on the inside', share: [0.30, 0.23, 0.10], set: -1, size: [0.55, 0.8], angle: [40, 50], at: [-20, 25], hollow: [-0.35, 0] },
    { key: 'squared', name: 'Squared-up section', share: [0.08, 0.10, 0.17], size: [0.95, 1.2], angle: [8, 14], at: [-50, -20], reach: 225, fast: [60, 110], after: 6, hollow: [0, 0.3] },
    { key: 'slab', name: 'Open slab', share: [0.03, 0.08, 0.27], set: 1, size: [0.9, 1.2], angle: [40, 48], at: [-20, 5], fast: [60, 190], after: 0.12, hollow: [0.4, 0.6] },
    { key: 'wide', name: 'Wide set, Second Bowl', share: [0.06, 0.07, 0.06], size: [0.7, 1.1], angle: [42, 50], at: [40, 90], out: [70, 110], reach: 130, hollow: [-0.3, 0] },
    { key: 'left', name: 'The left', share: [0.01, 0.02, 0.03], size: [0.8, 1.2], angle: [25, 32], at: [-20, 10], reach: 110, fast: [35, 60], after: 0.12, hollow: [0.1, 0.4], dir: -1 },
  ] },
  nazare: { swell: [330, 305, 280], kinds: [
    { key: 'first', name: 'First Peak', at: [-40, 40] },
    { key: 'cap', name: 'Capped, then backed off', share: [0.25, 0.10, 0.06], size: [0.6, 1.05], at: [-60, 60], reach: 110, limit: [0.25, 0.5] },
    { key: 'wall', name: 'Wall and closeout', share: [0.08, 0.13, 0.27], size: [0.6, 0.85], angle: [12, 22], at: [-20, 60], reach: 170, wedge: 0.25 },
    { key: 'second', name: 'Second Peak', share: [0.10, 0.10, 0.08], size: [0.5, 1], angle: [44, 52], at: [145, 185], reach: 200 },
    { key: 'third', name: 'Third Peak', share: [0.05, 0.05, 0.04], size: [0.5, 0.9], angle: [44, 52], at: [300, 350], reach: 180 },
    { key: 'hollow', name: 'Hollow left', share: [0.01, 0.03, 0.07], big: [3, 0.7], size: [0.7, 0.95], angle: [40, 50], at: [80, 120], reach: 190, hollow: [0.5, 0.65], wedge: 0.4 },
    { key: 'small', name: 'Small one between sets', share: [0.10, 0.07, 0.07], set: -1, size: [0.35, 0.6], at: [-50, 50] },
  ] },
  jaws: { swell: [350, 326, 305], kinds: [ // 10 to 90% of the big swell at the Pauwela buoy comes from 317 to 347 degrees; at 299 Moloka'i starts to shade the reef
    { key: 'bowl', name: 'Peak into West Bowl', angle: [38, 48], at: [-15, 25], fast: [90, 120], after: 0.5 },
    { key: 'north', name: 'North peak, short wall', share: [0.45, 0.18, 0.05], size: [0.75, 1.05], angle: [44, 54], at: [-20, 10], reach: 130, hollow: [-0.2, 0.1] },
    { key: 'west', name: 'West wall', share: [0.02, 0.12, 0.35], size: [0.85, 1.15], angle: [28, 38], at: [-30, 0], reach: 210, hollow: [0, 0.3] },
    { key: 'closeout', name: 'Bowl shuts', share: [0.02, 0.035, 0.08], big: [0.3, 1.6], set: 1, size: [1, 1.3], angle: [3, 8], at: [-20, 10], reach: 210, hollow: [0.1, 0.4] },
    { key: 'small', name: 'Small one between sets', share: [0.10, 0.09, 0.09], set: -1, size: [0.45, 0.65], angle: [42, 52], at: [-15, 20], reach: 130, hollow: [-0.4, -0.1] },
  ] },
  waimea: { swell: [345, 321, 306], kinds: [ // 10, 50 and 90% of the hours with 4 m of swell and more at the Waimea buoy (NDBC 51201, 2017 to 2024)
    // Angles: Walker, Palmer and Kukea (1972) measured 80 degrees here on one wave of 5.2 m. Over the survey, where the depth is 1.28 times the height of the wave, one of 5 to 8 m peels at 54 to 68 degrees as far as 125 m from the peak, one of 10 m at 24 to 29.
    // Small ones: from both. Big ones: an estimate. If the wave falls from 10 m at the peak to 6 on the shoulder, the first 100 m of that line run at 43 degrees. How the wave bends round the point is left out (docs/SOURCES.md)
    { key: 'peak', name: 'Drop and shoulder', angle: [42, 48], at: [-12, 12] },
    { key: 'steep', name: 'Late drop over the ledge', share: [0.10, 0.18, 0.22], set: 1, size: [1, 1.2], angle: [34, 40], at: [-10, 8], hollow: [0.2, 0.45] },
    { key: 'closeout', name: 'The bay closes out', share: [0.01, 0.015, 0.02], big: [0, 14], set: 1, size: [1.15, 1.3], angle: [2, 7], at: [-20, 10], reach: 300, hollow: [0, 0.3] }, // the 16 m line runs level across the bay: only waves of some 16 m of face reach it
    { key: 'small', name: 'Smaller, on the inside', share: [0.30, 0.25, 0.12], set: -1, size: [0.55, 0.8], angle: [62, 68], at: [-15, 20], out: [30, 60], hollow: [-0.35, 0] },
  ] },
  sunset: { swell: [345, 336, 300], kinds: [ // Surfline: best from 300 to 340; the more west, the more it feeds the west peak. Shares, sizes and lengths are chosen
    { key: 'point', name: 'Wall from the point', angle: [53, 57], at: [-25, 25] },
    { key: 'bowl', name: 'Into the inside bowl', share: [0.10, 0.17, 0.12], size: [0.95, 1.1], angle: [53, 56], at: [-10, 30], fast: [165, 200], after: 0.8, hollow: [0.4, 0.6] },
    { key: 'west', name: 'West peak', share: [0.05, 0.15, 0.40], set: 1, size: [1.05, 1.25], angle: [49, 52], at: [55, 100], reach: 240, hollow: [0.2, 0.45] }, // the swell from the west stands up beside the channel, further along
    { key: 'small', name: 'Small one between sets', share: [0.12, 0.10, 0.10], set: -1, size: [0.55, 0.75], angle: [54, 58], at: [-10, 50], reach: 280, hollow: [-0.2, 0] },
  ] },
  wedge: { swell: [170, 187, 205], kinds: [ // the swells of summer, from the south; limits, shares and sizes are chosen
    { key: 'peak', name: 'Peak off the jetty', angle: [33, 39], out: [-13, -3], at: [24, 49] },
    { key: 'small', name: 'Small one between sets', share: [0.2, 0.2, 0.2], set: -1, size: [0.5, 0.75], angle: [33, 41], out: [-13, -3], at: [24, 49], hollow: [-0.3, 0] },
  ] },
  steamer: { swell: [300, 280, 225], kinds: [ // north-west swell bends in round the point, west comes straight, south-west is the summer's. No closeouts. Shares, sizes and lengths are chosen
    { key: 'point', name: 'Point wall', angle: [52, 56], out: [18, 30], fast: [165, 195], after: 0.45 },
    { key: 'mellow', name: 'Fat and slow', share: [0.25, 0.20, 0.30], size: [0.8, 1], angle: [55, 59], out: [18, 30], at: [-10, 25], fast: [170, 200], after: 0.5, hollow: [-0.3, -0.1] },
    { key: 'steep', name: 'Steeper section inside', share: [0.10, 0.15, 0.08], size: [0.95, 1.15], angle: [50, 54], fast: [130, 165], after: 0.45, hollow: [0.5, 0.75] },
    { key: 'small', name: 'Small one between sets', share: [0.10, 0.10, 0.12], set: -1, size: [0.55, 0.75], angle: [52, 57], at: [0, 40], fast: [170, 200], after: 0.5, reach: 260, hollow: [-0.3, -0.1] },
  ] },
  ditch: { swell: [270, 270, 270], kinds: [{ key: 'wave', name: 'The wave', share: [1, 1, 1] }] },
  rincon: { swell: [300, 275, 250], kinds: [ // a winter wave: west straight in, north-west bent round the point, south-west seldom gets past the islands. No closeouts. Angles and where the line bends: the map. Shares, sizes and the fast section are chosen
    { key: 'point', name: 'Point wall', angle: [44, 48], out: [0, 8], fast: [185, 210], after: 1.7 },
    { key: 'mellow', name: 'Soft shoulder', share: [0.25, 0.20, 0.30], size: [0.8, 0.95], angle: [47, 51], out: [0, 8], at: [-10, 25], fast: [185, 215], after: 1.5, hollow: [-0.25, -0.1] },
    { key: 'section', name: 'Section to outrun', share: [0.10, 0.15, 0.10], size: [0.95, 1.12], angle: [43, 46], out: [0, 8], fast: [115, 150], after: 0.8, reach: 230, hollow: [0.25, 0.45] }, // the line does not bend into the cove but runs straighter, over somewhat deeper water: from there on the lip runs away, and it ends sooner
    { key: 'small', name: 'Small one between sets', share: [0.12, 0.10, 0.12], set: -1, size: [0.55, 0.75], angle: [45, 50], at: [0, 40], fast: [185, 215], after: 1.5, reach: 270, hollow: [-0.25, -0.1] },
  ] },
};
export interface Kind { key: string; name: string; share?: number[]; big?: number[]; set?: number; size?: number[]; angle?: number[]; at?: number[]; out?: number[]; reach?: number; fast?: number[]; after?: number; hollow?: number[]; limit?: number[]; wedge?: number; dir?: number }
const POINTS = 'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' '), mix = (a: number, b: number, f: number) => a + (b - a) * f;
// Compass direction the swell comes from. The slider's ends are assumed limits of the directions in which each break works.
export const swellFrom = (key: string, v: number) => { const [a, b, c] = KINDS[key].swell; return Math.round(v < 0 ? mix(b, a, -v) : mix(b, c, v)); };
export const swellName = (key: string, v: number) => { const d = swellFrom(key, v); return `${POINTS[Math.round(d / 22.5) % 16]}, ${d}°`; };
// Shares at one swell angle and size, all adding up to 1. vary: 0 gives the main kind only.
export function shares(key: string, swell = 0, size = 1, vary = 1) {
  const K = KINDS[key].kinds, v = Math.min(1, Math.max(-1, swell)), out = K.map(({ share, big = [1, 1] }, i) => i ? Math.min(1, Math.max(0, vary)) * Math.max(0, v < 0 ? mix(share![1], share![0], -v) : mix(share![1], share![2], v)) * Math.max(0, size < 1 ? mix(1, big[0], (1 - size) / 0.5) : mix(1, big[1], (size - 1) / 0.45)) : 0);
  out[0] = 1 - out.reduce((a, b) => a + b, 0); return out;
}
