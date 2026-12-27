#!/bin/bash
set -u
cd "$(dirname "$0")/.."
L=tv006ui/logs; N=lite-compat-lab/self-inspector/node-v8.12.0-linux-x64/bin/node
fail=0
run(){ local name=$1;shift; echo "START $name"; if "$@" >"$L/$name.log" 2>&1;then echo "PASS $name";else echo "FAIL $name";tail -5 "$L/$name.log";fail=1;fi; }
run controller "$N" tv006ui/packed/test-controller.js
run lifecycle "$N" tv006ui/packed/test-lifecycle.js
run ui node tv006ui/packed/test-ui.js
for t in session-ui regression005 safe-launch tv double media memory passive replay reparent incremental;do run "$t" node "tv006ui/test-$t.js";done
run compare node tv006ui/test-soak.js compare
run modern env EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" node tv006ui/test-modern.js
exit $fail
