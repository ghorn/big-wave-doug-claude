# Later spots

Not started. Four breaks come first: Teahupo'o, Pipeline, Mavericks and Nazaré.

## Confirmed

Maui has two separate entries. The surf break is decided: Pe'ahi (Jaws). The open-water spot for wingfoiling and downwind is a different decision, still open.

| Spot | Kind | What the engine needs that it lacks |
|---|---|---|
| Maui surf break: Pe'ahi (Jaws) | Big reef right, some lefts | New solved sections, reef and cliff. A wide lip that drops in several large teeth at once, and a clear curtain that stays in view above the splash |
| Waimea Bay, O'ahu | Big-wave right off a point | New solved sections, reef and bay. Mostly a drop: a wide, tall face, a heavy clear curtain and a white wall close behind the riders, then deep water. Clean-up sets that break farther out, and a shore break inside |
| The Wedge | Shore-break peak | A second wave reflected off the jetty that crosses the first (Nazaré's crossing peaks need the same thing), and backwash off the steep beach that runs out, meets the next wave and bursts upward |
| San Diego: Black's, Swami's | Beach peak; reef point right | Ordinary-size, softer waves; longer rides |
| Santa Cruz: Steamer Lane | Point break | Long point-break peel over several sections |
| San Francisco: Ocean Beach | Beach break | Shifting sandbar peaks |
| Skeleton Bay, Namibia | Sand-bottom point left | A very long, fast barrel along a sand spit; cameras and reef line for rides far longer than today's |
| Shipstern Bluff, Tasmania | Reef slab right | Large steps that rise up the face; builds on the shelves planned for Mavericks |
| Crissy Field, 3rd Avenue | Open water, wingfoil | A wind-driven sea with no breaking wave, strong wind, tidal current |
| Hood River, Oregon | Open water, wingfoil | River wind against current, which steepens the swell; river banks instead of open sea |
| Maui open water, north shore, **undecided** | Open water, wingfoil and downwind | Trade wind and swell, outer reef; see below |
| Maui open water, channel, **undecided** | Open water, downwind | Large open-ocean wind swell travelling with the rider |

## Possible, not confirmed

Ideas only. Do not start these without a decision.

| Spot | Why it is interesting |
|---|---|
| Jeffreys Bay, South Africa | Fast, long right point |
| Cloudbreak, Fiji | Long, powerful reef left |
| Cortes Bank | Giant waves in open ocean, far from land |
| Malibu or Waikiki | Mellow waves for learning |

## Shared work

Shared pieces, in useful order: the wind field, water velocity below the surface, an open-water sea made of many wave trains, then crossing waves. The first three are built: [Open water](SEA.md) takes a place as data, with fetch, swells and a stream.

## Seeing the place and the physics

Asked for, and being built for the first four breaks. Every later spot needs them too.

- **Coastlines.** The real land behind each break, from open elevation data, lit by the same sun and haze as the sea. Realistic, and worth looking at.
- **Minimap.** Depth colours and contours, shoreline, rocks and reef, with the live waves, whitewater, wind, swell and viewpoint on top. Later the rider, and gust patches for wingfoiling.
- **Wind you can see.** Particles carried by the same wind function the wing will feel.
- **Debug views.** Arrows for water and wind velocity, on the surface and in a slice through the wave; mesh, seafloor and contact points. They draw the numbers the physics returns, not a copy, so a wrong number is visible.

## Maui open water: undecided

Candidates, all on the same stretch of north shore: Kanaha (one of the island's most popular wingfoil beaches), Ho'okipa (reef waves, best known for windsurfing) and Kahului Harbor (surf and wingfoil). The Maliko run is a downwind course of about 9.5 to 10 miles along that coast, ending at Kanaha or the harbour, so one long course might cover several of them. A Maui channel crossing would be a separate map. Not checked yet: exact positions, and whether one map can hold them at a useful scale.

## Open water: what it has to do

Realistic, not stylised. One gust field drives everything, so what you see is what the wing feels.

- **Gusts at many time scales.** Fast ones, seconds long, make the ride lively. Slow ones, minutes long, are the wind picking up and dying down. They move downwind as patches.
- **The water shows the wind.** Dark ripple patches appear almost at once under a gust. Whitecaps follow after a short delay, because waves must steepen and break first.
- **Whitecaps come from real crests.** They start on steep crests of the wave field, travel with them, then leave foam that fades. How many there are depends on the local wind and on how developed the sea is. Published fits put the start near 3.7 m/s (7 knots), with cover rising roughly as the cube of the wind above that.
- **The borderline test.** With wind just too light to foil, a rider sees whitecaps coming from upwind, waits, and pumps when they arrive. The test: whitecap cover upwind must predict the wind at the rider a little later, by the time the patch takes to travel, and lulls must look calmer.
- **By place.** Short, steep chop where the wind has little distance to work (3rd Avenue); wind against tidal current steepens it (Crissy Field); long swell under wind sea on Maui.

Sources for whitecap onset and cover: Goddijn-Murphy et al. 2011, Callaghan et al. 2008, Hwang and Sletten 2008, read as search excerpts only. Gust spectra and gust travel speed over water still need sources.
