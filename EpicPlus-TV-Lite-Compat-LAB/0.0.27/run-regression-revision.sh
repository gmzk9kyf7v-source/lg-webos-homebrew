#!/bin/bash
set -u
cd "$(dirname "$0")/.."
run(){ local name=$1;shift; echo "START $name"; "$@" >"tv027r4/logs/$name.log" 2>&1; x=$?; echo "$x" >"tv027r4/logs/$name.exit"; echo "END $name $x";}
run budget node tv027r4/test-script-budget.js
run buffer-browser node tv027r4/test-buffer-browser.js
run guard-unit node tv027r4/test-live-guard.js
run guard-browser node tv027r4/test-guard-browser.js
run control lite-compat-lab/self-inspector/node-v8.12.0-linux-x64/bin/node tv027r4/packed/test-controller.js
run lifecycle node tv027r4/packed/test-lifecycle.js
run ui node tv027r4/packed/test-ui.js
run coexist node tv027r4/test-coexist-controller.js
run replay node tv027r4/test-replay.js
run focus node tv027r4/focus-geometry022.js
run remote env THROTTLE=4 RUN_NAME=remote-027r4 node tv027r4/remote-edge.js
run modern-focus env EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" node tv027r4/focus-geometry022.js
run modern-remote env EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" THROTTLE=4 RUN_NAME=remote-modern-027r4 node tv027r4/remote-edge.js
run sections node tv027r4/test-all-sections.js
run diagnostics node tv027r4/test-diagnostics.js
run transition node tv027r4/test-transition017.js
run race node tv027r4/test-play-generation.js
run memory node tv027r4/test-memory-paired025.js
run observer node tv027r4/test-observer-burst025.js
run css node tv027r4/test-css-equivalence.js
