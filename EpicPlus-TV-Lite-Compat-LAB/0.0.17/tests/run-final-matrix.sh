#!/bin/bash
set -u
cd "$(dirname "$0")/.."
L=tv017/logs; d=tv017
N=lite-compat-lab/self-inspector/node-v8.12.0-linux-x64/bin/node
run(){ local name=$1;shift; echo "START $name"; if "$@" >"$L/$name.log" 2>&1;then echo "PASS $name"; echo 0 >"$L/$name.exit";else echo "FAIL $name";tail -5 "$L/$name.log";echo 1 >"$L/$name.exit";fi; }
(
run controller "$N" "$d/packed/test-controller.js"
run lifecycle "$N" "$d/packed/test-lifecycle.js"
run ui node "$d/packed/test-ui.js"
for t in session-ui regression005 safe-launch tv double media memory passive;do run "$t" node "$d/test-$t.js";done
) &
(
for t in replay reparent incremental profile-video launch-reopen all-sections virtual-remote input-lifecycle switching playback-mode theme-replay resource wheel-traces;do run "$t" node "$d/test-$t.js";done
) &
(
for t in remote-replay wheel-batches diagnostics optimizations large-catalogue;do run "$t" node "$d/test-$t.js";done
for t in wheel-edge diagnostic-edge observer-edge;do run "$t" node "$d/$t.js";done
run remote-edge-79 node "$d/remote-edge.js"
run remote-edge-modern env ENGINE=modern EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" node "$d/remote-edge.js"
run remote-replay-4x env THROTTLE=4 RUN_NAME=remote-replay-4x node "$d/test-remote-replay.js"
) &
wait
