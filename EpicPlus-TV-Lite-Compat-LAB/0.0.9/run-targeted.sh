#!/bin/bash
set -u
cd "$(dirname "$0")/.."
L=tv009/logs; fail=0
run(){ local name=$1;shift; echo "START $name"; if "$@" >"$L/$name.log" 2>&1;then echo "PASS $name";else echo "FAIL $name";tail -5 "$L/$name.log";fail=1;fi; }
for t in profile-video launch-reopen mutations-compare all-sections capture-sections virtual-remote input-compare input-lifecycle switching playback-mode theme-replay passive;do run "$t" node "tv009/test-$t.js";done
run native-fullscreen-modern env EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" node tv009/test-native-fullscreen.js
exit $fail
