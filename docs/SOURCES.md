# Sources

Gathered and checked on 26 December 2026. "Checked" means a second reader confirmed the claim on the source page.

## Technique

| Source | What it shows | Status |
|---|---|---|
| [Horizon Forbidden West, SIGGRAPH 2022](https://advances.realtimerendering.com/s2022/SIGGRAPH2022-Advances-Water-Malan.pdf) | Closest precedent. One animated cross-section stored in a texture, phase swept along the crest to peel. The curve was hand animated after a fluid simulation needed too much cleanup. No timings given. | Checked |
| [Surf's Up film rig, patent text](https://patents.google.com/patent/US8610721B2/en) | About eleven blended cross-section shapes per wave, explicitly not simulated. Offline film rig. | Checked |
| [Mihalef et al. 2004](https://www.math.fsu.edu/~sussman/BreakingWavesElectronic.pdf) | Library of 2D breaking-wave runs used as slices of a 3D wave. Offline. | Checked |
| [Thuerey et al. 2007](https://matthias-research.github.io/pages/publications/breakingWaves.pdf) | Shallow water plus a particle sheet for the lip. 41 to 75 fps on 2007 hardware. The height field itself does not overturn. | Checked |
| [Tessendorf notes](https://jtessen.people.clemson.edu/reports/papers_files/coursenotes2002.pdf) | FFT and Gerstner surfaces self-intersect. They do not throw a lip. | Checked |
| Vinje and Brevig 1981; Mikkelsen 2010; Bruneton et al. 2010 | Basis of the solver, the whitewater bump and the averaged Fresnel term. | Used from knowledge, not re-read |

## The breaks

- **Pipeline** is the only break here with a measured peel angle: 35 to 40° ([Walker, Palmer and Kukea](https://icce-ojs-tamu.tdl.org/icce/article/download/2894/2558/12435), checked). The other three angles are art direction.
- **Teahupo'o**: reef described as nearly 1:1 rising from deep water, against about 1:10 for Pipeline ([WSL](https://www.worldsurfleague.com/posts/266359/what-makes-teahupoo-tick), surf media).
- **Nazaré**: swell refracts and reflects along the canyon edge ([2026 preprint](https://egusphere.copernicus.org/preprints/2026/egusphere-2026-2778/), not peer reviewed). The engine only imitates the resulting wedge.
- **Nazaré, direction**: both ways break, but the left is described as the usual ride, and rights as rarely taken because currents pull toward the rocks by the cliff ([SurferToday](https://www.surfertoday.com/surfing/14701-how-to-successfully-ride-a-big-wave-in-nazare); [Wannasurf](https://en.wannasurf.com/spot/Europe/Portugal/North_Beira/praia_do_norte) lists right and left). Read as search excerpts only: neither page would open for a full check. The demo runs it as a left with a shorter, closing-out right.
- **Mavericks**: a shallow bedrock ridge focuses long-period westerly swell ([NOAA](https://sanctuaries.noaa.gov/news/press/2007/pr041607_items.html), checked).

Seafloor maps, their credits and licences: [FLOOR.md](FLOOR.md).

## Other surf products

- **[True Surf](https://www.meta.com/blog/true-surf-launch/)**: blended 2D animations of vertical slices, with a custom 2D water simulation as animation reference. No frame rate, solver or collision design disclosed. [Surfline](https://www.surfline.com/surf-news/introducing-true-surf-vr/5buR5InlKMMMi2tVdZ1KUh) describes hourly condition inputs, not per-frame fluid simulation.
- **[Waveor](https://www.waveor.com/)**: marketing claims only. No algorithm or benchmark found.
- **Leo's browser demo**: self-reported as one hour, no engine, raw code. The wave method, collision design and frame rate are unknown, and nothing here is inferred from the clip.
- **[SurfSaga](https://github.com/Aarya-Mhatre69/surfsaga)** and **[poro/surf](https://github.com/poro/surf)**: hand-authored sections morphed along the crest. READMEs read, not run. No measured frame rate. No code or assets were copied.
