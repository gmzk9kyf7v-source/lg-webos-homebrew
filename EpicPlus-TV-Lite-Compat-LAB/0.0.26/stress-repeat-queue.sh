#!/bin/bash
set -u
cd "$(dirname "$0")/.."
while [ ! -f tv026/logs/focus-exact-modern.exit ]; do sleep 2; done
cp tv026/logs/stress-025-79.json tv026/logs/stress-025-79-a.json
cp tv026/logs/stress-026-79.json tv026/logs/stress-026-79-a.json
# Reverse order to reduce drift bias from the shared host.
node tv026/stress.js 026 >tv026/logs/stress026-repeat.log 2>&1; echo $? >tv026/logs/stress026-repeat.exit
cp tv026/logs/stress-026-79.json tv026/logs/stress-026-79-b.json
node tv026/stress.js 025 >tv026/logs/stress025-repeat.log 2>&1; echo $? >tv026/logs/stress025-repeat.exit
cp tv026/logs/stress-025-79.json tv026/logs/stress-025-79-b.json
