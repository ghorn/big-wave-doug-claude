# Do our waves run too fast? No; Pipeline perhaps by 5 %

M measured in our waves (dev 49d4168, size 1, 24 waves a place, 21 at Nazare, at the peak, face upright, medians). R read at the source. O our own solver. I inference. No code changed.

1.2 to 1.3 sqrt(g h) belongs to waves about half to three quarters as high as the water is deep. Speed over sqrt(g h) rises with crest height over depth (a), so each place needs its own yardstick.

Yardstick (O): tools/bem.mjs run on five cases of Varing, Filipot, Grilli and others, "A new definition of the kinematic breaking onset criterion" (R, table 1, https://par.nsf.gov/servlets/purl/10219137). Breaker height over depth, theirs / ours: 1:15 2.176/2.16, 2.296/2.31; 1:20 1.724/1.71, 1.870/1.89; 1:35 1.314/1.32. The paper does not print the speed; it is read from our runs.

| a, crest over depth | c / sqrt(g h) in these runs |
|---|---|
| .65 | 1.20 |
| .75 | 1.34 to 1.53 |
| .82 | 1.45 to 1.49 |
| 1.06 | 1.60 |
| 1.18 | 1.76 to 1.82 |

| | a | C, m/s | C/sqrt(g h) | crest itself as the face stands up | yardstick (I) | |
|---|---|---|---|---|---|---|
| Steamer | .63 | 6.6 | 1.16 | 1.28 | 1.2 | fits |
| Mavericks | .62 | 15.3 | 1.20 | 1.20 | 1.2 | fits |
| Nazare | .64 | 17.0 | 1.27 | 1.27 | 1.2 | fits |
| Teahupo'o | .67 | 11.1 | 1.33 | 1.39 | 1.2 to 1.3 | a little fast |
| Sunset | .70 | 9.2 | 1.20 | 1.31 | 1.3 | fits |
| Jaws | .72 | 15.7 | 1.31 | 1.28 | 1.3 | fits |
| Pipeline | .81 | 9.7 (4 measured the crest; C is 10.1) | 1.51 | - | 1.45 to 1.49 | 1 to 4 % fast |
| Rincon | .84 | 7.7 | 1.40 | 1.50 | 1.5 | fits |
| Waimea | .89 | 14.4 | 1.43 | 1.56 | 1.5 | fits |
| The Wedge | 1.04 | 10.1 | 1.50 | 1.65 | 1.6 | fits |

- The lead's guess at Waimea: with the mean depth of the last L (20 m) C/sqrt(g h) is 1.30, not 1.43. It goes the way supposed, but is not needed.
- One speed all the way in is not quite what our crest does. In the solved sections it runs at .81 to 1.24 sqrt(gL) far out, .87 to 1.09 in the middle, 1.01 to 1.21 just before the face stands up. In the paper's cases it also stays within some 15 % over the last 5 time units and gets FASTER before breaking, though the water gets shallower.
- C cannot be set by itself. As the face stands up the fastest water in the solved section runs at .78 to 1.26 sqrt(gL), about as fast as the crest: that is what makes a lip. A crest slowed by 15 % under the same water would be outrun before it breaks: foam sliding through the crest, a lip out of nothing. Slower without a new solve means a smaller L: 10 % slower is 19 % lower.
- A lower C would also flatten the times: at Pipeline .87 C gives 16.5 m/s along the lip in place of 19.0, a ride of 10.6 s in place of 9.2.
- Mavericks: the reverse question. Its section was solved for 8.6 m of water where the lip is thrown; the survey has 16.6 m there. That supports "it breaks further out than the reef would have it".

Not shown: field data for waves as high as these over such steep reefs; Grilli and others 1997 and Tissier and others 2011 could not be read (server down, paywall). The yardstick is for single waves without a trough, on plane slopes. The survey depth at one place is good to perhaps half a metre and the tide is a choice, which at Pipeline is as large as the 5 %.
