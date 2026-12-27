// Stamps the build into the wasm: optimisation level, and a hash of the sources so a stale committed file is caught.
fn main() {
    let mut h = 0x811c9dc5u32; // FNV-1a, line endings ignored; rust/host.mjs computes the same
    for f in ["src/lib.rs", "Cargo.toml"] { println!("cargo:rerun-if-changed={f}"); for b in std::fs::read(f).unwrap() { if b != b'\r' { h = (h ^ b as u32).wrapping_mul(0x01000193); } } }
    println!("cargo:rustc-env=WAVE_OPT={}\ncargo:rustc-env=WAVE_SRC={h}\ncargo:rerun-if-changed=build.rs", std::env::var("OPT_LEVEL").unwrap());
}
