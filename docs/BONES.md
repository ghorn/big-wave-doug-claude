# What breaks in a fall

`src/play/bones.js` looks at the falling rider and never touches him. It reads how fast each part of the rag doll meets the water, the bottom and the board, turns that into a load, and compares it with what a body stands. `src/play/xray.js` draws the result. A child (`gentle`) breaks nothing, whatever happens.

Chance is only in how strong his bones are. Each bone gets one number, drawn from a seed made of the place, the wave, the start time and the step at which he fell. So the same ride breaks the same bones.

## Loads and limits with a source

| What | Load | Half of all men break at | From |
|---|---|---|---|
| Neck, head first into water | 17.4 N per (m/s)² | 4.15 kN, the middle of 2.4 to 5.9 | [1] |
| Skull, head first into water | the same | 5.2 kN, the middle of 4.2 to 6.2 | [1] |
| Collarbone, hands first into water | 8.9 N per (m/s)² | 2.75 kN, the middle of 2.06 to 3.43 | [1] |
| Heel, feet first into water | 27.3 N per (m/s)² | 7.0 kN; fractures of foot and ankle were seen from 4.3 to 11.4 | [1], [2] |
| Shin, feet first into water | the same | 12 kN, the middle of 7.9 to 16 | [1] |
| Eardrum, side of the head into water | half the density times speed squared | 100 kPa, from blasts; it can happen from about 35 | [3] |

That the middle of a range is where half of them break is our reading; the paper gives ranges and no probabilities. The factor for hands first is worked back from its height of 12 m. For feet first the paper names its factor once as 22 and twice as 11; 11 is used. Air in the water lowers every load by its share.

## Chosen, with no source for the number

- **Flat against the water**: ribs at 17 m/s (a drop of 15 m), back at 16.5 when he lands on his seat, shoulder blade at 20. Tests with a small, hard ram broke ribs from about 9 m/s [4], but water spreads the blow over the whole trunk.
- **Against the bottom**: 4.5 m/s for the neck up to 7 for heel and shin on rock or reef, 1.6 times as fast on sand.
- **Against the board**: 30 J for the nose up to 110 J for the shin. Only the speed at which they close in counts, across the side of the board that he meets. Its flat may bring three times as much as its edge.
- **How much men differ**: a quarter, as the spread of the logarithm of the load.
- **A vest** lets ribs and back stand 1.2 times the load.

## What surfers really break

- Of 702 injuries in New Zealand, 9.9 % were to bones, 5.8 % to ribs or breastbone, 1.5 % were burst eardrums; 25.9 % came from the surfer's own board and 13.7 % from the sea floor [5].
- Over several surveys, the surfer's own board caused 38.6 % of the injuries [6].
- Tom Lowe broke five ribs at Teahupo'o [7]; Andrew Cotton broke his back at Nazaré [8].
- We found no survey of big-wave surfers alone, so how often bones break on big waves is not checked against anything.

## Not in it yet

- Torn ligaments and shoulders pulled out of their sockets: the rag doll does not know the twist in a joint.
- The thigh bone: no way of breaking it is worked out. The picture has it ready.
- Fins. They cut, and cuts are not shown.
- The bottom seldom matters. In falls run over the surveyed sea floor he touched it in 8 of 100 at Pipeline and 1 of 100 at Teahupo'o, and in none of about 40 each at Steamer, Jaws, Mavericks and Nazaré. A bone broke on it in fewer than 1 fall in 100 at either reef. Whether real surfers hit those reefs more often is not checked.

## Sources

1. Pandey and others, Slamming dynamics of diving and its implications for diving-related injuries, 2022: https://pmc.ncbi.nlm.nih.gov/articles/PMC9328685
2. Yoganandan and others, Dynamic axial tolerance of the human foot-ankle complex, 1996, summary only: https://saemobilus.sae.org/papers/dynamic-axial-tolerance-human-foot-ankle-complex-962426
3. Eardrum rupture, at what pressure?, seen in a search result only: https://hearinghealthmatters.org/waynesworld/2012/eardrum-rupture-at-what-pressure/
4. Impact tolerance and response of the human thorax II, 1974, seen in a search result only: https://saemobilus.sae.org/papers/impact-tolerance-response-human-thorax-ii-741187
5. Surfing injuries in New Zealand, 2021: https://pmc.ncbi.nlm.nih.gov/articles/PMC8544252/
6. Acute injuries in surfing, a review, 2020: https://pmc.ncbi.nlm.nih.gov/articles/PMC7076752/
7. Seen in a search result only: https://www.theinertia.com/news/tom-lowe-teahupoo-wipeout-breaks-5-ribs-punctures-lung/
8. Seen in a search result only: https://www.upi.com/Sports_News/2017/11/10/Andrew-Cotton-British-big-wave-surfer-breaks-back-in-terrifying-wipeout/4071510348226/
