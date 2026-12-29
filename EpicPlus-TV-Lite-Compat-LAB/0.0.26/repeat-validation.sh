#!/bin/bash
set -u
cd "$(dirname "$0")/.."
while [ ! -f tv026/logs/final-mse025.exit ]; do sleep 2; done
run(){ local name=$1;shift; echo "START $name"; "$@" >"tv026/logs/$name.log" 2>&1; x=$?; echo "$x" >"tv026/logs/$name.exit"; echo "END $name $x";}
run capacity025-repeat node tv025/test-capacity018.js 025
run capacity026-repeat node tv026/test-capacity018.js 026
run guard-browser-final node tv026/test-guard-browser.js
