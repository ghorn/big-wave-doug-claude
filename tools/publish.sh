#!/bin/sh
# sh tools/publish.sh BUILT_SITE VERSION EXPECTED_MAIN PAGECHECK.txt "what is new"
# One plain commit on main (the live site), never a force push. PAGECHECK.txt: output of
#   node tests/browser/site.mjs BUILT_SITE LAST_BUILT_SITE --only pages     must end in "all well"
set -e
URL=https://github.com/ghorn/big-wave-doug-claude; LIVE=https://ghorn.github.io/big-wave-doug-claude
SITE=$(cd "$1" && pwd); [ "$(tail -1 "$4")" = "all well" ] || { echo "the page check did not pass"; exit 1; }
M=$(git ls-remote $URL main | cut -c1-7); [ "$M" = "$3" ] || { echo "main is $M, not $3"; exit 1; }
D=$(mktemp -d); git clone -q --depth 1 --branch main $URL "$D/pub"; cd "$D/pub"; cp -r "$SITE"/. .; git add -A; git diff --cached --stat | tail -1
git commit -qm "Release $2: $5"; git push origin HEAD:main
V=$(grep -o "wave-lab-[0-9a-f]*" sw.js | head -1); for i in $(seq 30); do v=$(curl -s "$LIVE/sw.js?$i" | grep -o "wave-lab-[0-9a-f]*" | head -1); [ "$v" = "$V" ] && break; sleep 12; done; echo "live $v, want $V"
git ls-files | grep -v '^\.\|^tools/\|^tests/' | xargs -P 8 -I{} sh -c 'a=$(curl -s "'$LIVE'/{}?v='$$'" | sha256sum | cut -c1-16); b=$(sha256sum < "{}" | cut -c1-16); [ "$a" = "$b" ] && echo same || echo "DIFFERENT {}"' | sort | uniq -c
