#!/bin/sh
set -eu
base="$(cd "$(dirname "$0")/.." && pwd)"
cd "$base/game"
export BLOOD_DB="${SCUFF_DB:-${XDG_CACHE_HOME:-$HOME/.cache}/one-last-scuff/blood-0.0.24}"
blood="${BLOOD:-$HOME/.blood/toolchains/v0.0.24/blood}"
if [ ! -x "$blood" ]; then blood=blood; fi
case "$("$blood" --version)" in
  "blood 0.0.24 "*) ;;
  *) echo 'Expected Blood 0.0.24. Set BLOOD to the pinned compiler.' >&2; exit 1 ;;
esac
if [ -x /opt/homebrew/opt/llvm@22/bin/clang ]; then
  export BLOOD_CC="${BLOOD_CC:-/opt/homebrew/opt/llvm@22/bin/clang}"
  export BLOOD_WASM_LD="${BLOOD_WASM_LD:-/opt/homebrew/opt/lld@22/bin/wasm-ld}"
fi
case "${1:-build}" in
  build) node "$base/scripts/layout.mjs" && "$blood" build scuff --emit cdylib --target wasm32-unknown-unknown --opt 3 -o "$base/site/play/scuff.wasm" ;;
  *) "$blood" "$@" ;;
esac
