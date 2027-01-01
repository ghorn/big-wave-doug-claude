// Player-facing companion to docs/EARLY-LOOK.md. Separate measured limits
// and omissions from questions that still need a ride or a reference.
export const EARLY = {
  wing: {
    known: 'The wing and foil can be hard to balance together. Takeoffs, steady flight and turns are unreliable.',
    check: 'First get surf foil handling right. Then check the wing on both tacks, from getting up to turning and easing the power.'
  },
  surffoil: {
    known: 'Takeoff, height control and the transition back onto the water still need tuning. The balance between steering and pitch can be hard to read.',
    check: 'Try lifting off, holding a low flight through a turn and settling back down. Check both directions and several speeds.'
  },
  sunset: {
    known: 'How often the west peak breaks and how uneven the wall gets are estimates. Paddle starts cover a limited range of sizes on the nine-foot gun.',
    check: 'Compare the first turn and the timing of the inside bowl across different swells. Check how smoothly it plays on a phone.'
  },
  wedge: {
    known: 'The reflected wave and the peak follow a shared timing. A smaller, later reflection off the jetty is missing. The backwash follows a preset pattern.',
    check: 'Watch where the two waves meet as the swell turns. Compare the timing and the water rushing back off the sand with footage.'
  },
  waimea: {
    known: 'The wave at the sand runs only a short way up the beach. We estimate how big a set has to be to close out the whole bay.',
    check: 'Follow the same wave from the ledge to shore. Compare the drop, the closing shoulder and how much height it loses.'
  },
  jaws: {
    known: 'We have less evidence for the length and speed of the left. As the barrel shuts, its roof and floor can briefly move out of step with the water.',
    check: 'Time both sides of the peak against footage and check whether the closing barrel affects the board.'
  },
  ditch: {
    known: 'On tiny waves a shortboard can span most of the face. The suggested settings are starting points. Ink traces follow the curl but leave out sideways drift and mixing.',
    check: 'Compare starts and turns on the same wave with different boards, especially below one metre. Check the cost of the ink on a phone.'
  },
  efoil: {
    known: 'At 31 km/h the foil needed about a third more power than in a reference ride with a different wing. The propeller’s wash over the rear wing is missing.',
    check: 'Match the wing and rider weight, then compare power and lift. Show how the rider balances on a sloping wave in the 3D view.'
  },
  ski: {
    known: 'The rider judges lean from vertical, even on a steep face. In coasting trials the ski ran a few metres past the longest reference stops.',
    check: 'Compare turns across both faces of a wave. Measure stopping distance with the throttle closed and again with the brake.'
  },
  kayak: {
    known: 'The kayak still rolls on unbroken water, especially at Rincon. Bracing has made repeat rolls in white water less common.',
    check: 'Trace what tips the hull before the foam arrives. Can a well-timed brace save it, and is it now too easy to stay upright in foam?'
  },
  sail: {
    known: 'The dinghy can creep backwards in still water. At two knots the hull has about twice the drag measured in a tow test, slowing it in light wind.',
    check: 'Check the hull at rest, repeat the tow test and compare speed upwind in a light breeze.'
  },
  foiler: {
    known: 'It takes about ten knots of wind to fly in our trials. Sailors report about seven. The boat also loses speed upwind and comes down in gybes.',
    check: 'Vary the wind and course, then try turning through the wind with a sailor adjusting weight and sail trim.'
  },
  skiff: {
    known: 'Each sail feels the wind independently. The big downwind sail stays full even when it should collapse.',
    check: 'Compare speed at several wind angles with a real skiff. Watch the crew move on the wire through turns and gusts.'
  },
  cat: {
    known: 'Upwind speed is close to a racing reference. Downwind figures are harder to compare because the wind strength is missing. The model leaves out wind under the trampoline.',
    check: 'Match wind and course, then watch when a hull lifts or a bow digs in, both on smooth water and in foam.'
  }
};
