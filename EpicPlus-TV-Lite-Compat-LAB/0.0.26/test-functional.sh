#!/bin/bash
set -u
cd "$(dirname "$0")/.."
run(){ local name=$1;shift; echo "START $name"; "$@" >"tv026/logs/$name.log" 2>&1; x=$?; echo "$x" >"tv026/logs/$name.exit"; echo "END $name $x";}
run css node tv026/test-css-equivalence.js
run control lite-compat-lab/self-inspector/node-v8.12.0-linux-x64/bin/node tv026/packed/test-controller.js
run lifecycle node tv026/packed/test-lifecycle.js
run ui node tv026/packed/test-ui.js
run coexist node tv026/test-coexist-controller.js
run sections node tv026/test-all-sections.js
run diagnostics node tv026/test-diagnostics.js
run media node tv026/test-media.js
run race node tv026/test-play-generation.js
run transitions node tv026/test-transition017.js
run edge node tv026/test-020-edge.js
run focus node tv026/focus-geometry022.js
run remote env THROTTLE=4 RUN_NAME=remote-026 node tv026/remote-edge.js
run capacity node tv026/test-capacity018.js 026
run observer-burst node tv026/test-observer-burst025.js
run memory node tv026/test-memory-paired025.js
run large node tv026/test-large-paired025.js
run modern-focus env EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" node tv026/focus-geometry022.js
run modern-remote env EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" THROTTLE=4 RUN_NAME=remote-modern-026 node tv026/remote-edge.js
run baseline-mse-check node tv026/test-live-guard.js
