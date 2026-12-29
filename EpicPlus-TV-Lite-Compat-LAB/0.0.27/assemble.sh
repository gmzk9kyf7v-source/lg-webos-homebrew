#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
node compact.js
node --check stage/service/early-script.js
