#!/bin/bash
set -u
cd "$(dirname "$0")/.."
run(){ local name=$1;shift; echo "START $name"; "$@" >"tv027/logs/$name.log" 2>&1; x=$?; echo "$x" >"tv027/logs/$name.exit"; echo "END $name $x";}
run css node tv027/test-css-equivalence.js
run control lite-compat-lab/self-inspector/node-v8.12.0-linux-x64/bin/node tv027/packed/test-controller.js
run lifecycle node tv027/packed/test-lifecycle.js
run ui node tv027/packed/test-ui.js
run coexist node tv027/test-coexist-controller.js
run sections node tv027/test-all-sections.js
run diagnostics node tv027/test-diagnostics.js
run media node tv027/test-media.js
run race node tv027/test-play-generation.js
run transitions node tv027/test-transition017.js
run edge node tv027/test-020-edge.js
run focus node tv027/focus-geometry022.js
run remote env THROTTLE=4 RUN_NAME=remote-027 node tv027/remote-edge.js
run capacity node tv027/test-capacity018.js 027
run observer-burst node tv027/test-observer-burst025.js
run memory node tv027/test-memory-paired025.js
run large node tv027/test-large-paired025.js
run modern-focus env EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" node tv027/focus-geometry022.js
run modern-remote env EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" THROTTLE=4 RUN_NAME=remote-modern-026 node tv027/remote-edge.js
run baseline-mse-check node tv027/test-live-guard.js
