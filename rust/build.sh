#!/bin/sh
# Rebuilds rust/bem.wasm. Needs Rust with the wasm32-unknown-unknown target; flags are in Cargo.toml and .cargo/config.toml.
set -e; cd "$(dirname "$0")"
cargo build --release --locked
cp target/wasm32-unknown-unknown/release/wave_bem.wasm bem.wasm
node host.mjs
