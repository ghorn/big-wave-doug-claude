# Rust in the solver

**What is in Rust.** `rust/src/lib.rs` is the inner loop of the offline wave tank: the influence matrices, the LU solve and the step that joins them. It compiles to `rust/bem.wasm` (35 KB, committed), so solving needs only Node. `rust/host.mjs` loads it. No third-party crates.

**What is not.**
- The rest of the tank (time stepping, regridding, lip contact) stays in `tools/bem.mjs`; it takes little of the time.
- The browser runs no Rust. Surface queries would gain 2 to 3 µs each over the same algorithm in plain JavaScript, too little to justify a third copy of the wave maths. Reconsider at many hundreds of queries a frame. Drawing is already on the GPU.
- There is no native build: WASM was within about 35% of it and one file runs everywhere.

**Choosing the loop.** `solveTank(cfg, log, kernel)` takes either kernel. The default is WASM. If the file is missing or is not a release build, JavaScript takes over and says so. `JS=1 node tools/solve.mjs` forces it. `jsKernel` in `tools/bem.mjs` is the readable reference: change it first, then the Rust.

**Build** (Rust with the `wasm32-unknown-unknown` target; built here with rustc 1.100.1):

```
sh rust/build.sh                      # writes rust/bem.wasm: commit it with the source
node --test tests/solver.test.mjs     # under a second
node rust/bench.mjs                   # about 15 s
```

The profile is opt-level 3, fat LTO, one codegen unit, panic abort, simd128. Debug assertions or a missing simd128 fail to compile. The wasm also carries its optimisation level and a hash of `lib.rs` and `Cargo.toml`: the host refuses anything but opt-level 3, and a test fails if the committed file is older than its source.

**Measured** on a shared 4-core 2.1 GHz Xeon, Node 22, load average 2.6 to 2.8 from other work. Lip-touchdown geometry, 271 unknowns, 100 interleaved repeats, ms, min / median:

| | JavaScript | WASM | ratio of medians |
|---|---|---|---|
| influence matrices | 2.92 / 3.14 | 0.69 / 0.83 | 3.8 |
| LU | 11.12 / 11.59 | 1.25 / 1.35 | 8.6 |
| whole solve | 11.93 / 14.91 | 1.88 / 2.40 | 6.2 |
| first 20 tank steps (7 repeats) | 1009 / 1193 | 147 / 165 | 7.2 |

One complete section (teahupoo-a, one run each, partly overlapping): 47 s in JavaScript, 10 s in WASM. All eight in WASM: about 60 s, seven of them two at a time.

**Agreement.** Tests require 1e-10 relative to the largest entry (per row for the matrices). For the eight sections of milestone 3, complete WASM solves gave the saved frame counts and end times (to 1.1e-10). The largest difference in any stored value is 1.9e-6 (position, one Float32 step at x above 16); velocities differ by at most 2.4e-7. Re-baking from them leaves the atlas within 1e-3, except in row 119 of 200 of nazare-b. That is the moment the collapsing tube closes to a point: almost 70 columns coincide, and the bake takes velocity, thickness and sky directions from rounding (u flips between 0.14 and 0.93). It is a weakness of the bake, already in the committed atlas, not of the solver.
