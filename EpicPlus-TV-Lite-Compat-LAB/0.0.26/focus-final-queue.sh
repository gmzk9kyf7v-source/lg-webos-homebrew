#!/bin/bash
set -u
cd "$(dirname "$0")/.."
while [ ! -f tv026/logs/guard-browser-final.exit ]; do sleep 2; done
node tv026/focus-geometry022.js > tv026/logs/focus-exact79.log 2>&1; echo $? > tv026/logs/focus-exact79.exit
EPIC_CHROME79="$PWD/compare-lab/cft/chrome-headless-shell-linux64/chrome-headless-shell" node tv026/focus-geometry022.js > tv026/logs/focus-exact-modern.log 2>&1; echo $? > tv026/logs/focus-exact-modern.exit
