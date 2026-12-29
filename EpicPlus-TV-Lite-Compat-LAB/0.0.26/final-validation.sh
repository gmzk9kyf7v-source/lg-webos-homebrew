#!/bin/bash
set -u
cd "$(dirname "$0")/.."
while [ ! -f tv026/logs/mse-live-final.exit ]; do sleep 2; done
echo "MSE $(cat tv026/logs/mse-live-final.exit)"
run(){ local name=$1;shift; echo "START $name"; "$@" >"tv026/logs/final-$name.log" 2>&1; x=$?; echo "$x" >"tv026/logs/final-$name.exit"; echo "END $name $x";}
run css node tv026/test-css-equivalence.js
run control lite-compat-lab/self-inspector/node-v8.12.0-linux-x64/bin/node tv026/packed/test-controller.js
run lifecycle node tv026/packed/test-lifecycle.js
run ui node tv026/packed/test-ui.js
run coexist node tv026/test-coexist-controller.js
run media025 node tv025/test-media.js
run media026 node tv026/test-media.js
run capacity025 node tv025/test-capacity018.js 025
run capacity026 node tv026/test-capacity018.js 026
run sections node tv026/test-all-sections.js
run diagnostics node tv026/test-diagnostics.js
run race node tv026/test-play-generation.js
run transitions node tv026/test-transition017.js
run edge node tv026/test-020-edge.js
run focus node tv026/focus-geometry022.js
run remote env THROTTLE=4 RUN_NAME=remote-026-final node tv026/remote-edge.js
run observer-burst node tv026/test-observer-burst025.js
run memory node tv026/test-memory-paired025.js
run large node tv026/test-large-paired025.js
run modern-focus env EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" node tv026/focus-geometry022.js
run modern-remote env EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" THROTTLE=4 RUN_NAME=remote-modern-026-final node tv026/remote-edge.js
run stress025 node tv026/stress.js 025
run stress026 node tv026/stress.js 026
run mse025 env TEST_HEIGHT=1080 CHECK_GUARD=0 TEST_SCRIPT="$PWD/tv025/packed/service/early-script.js" node tv026/test-mse-live.js 120 2
