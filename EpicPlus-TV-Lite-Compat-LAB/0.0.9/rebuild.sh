#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
HOME=$PWD/tv009/home TMPDIR=$PWD/tv009/tmp node lg-official-lab/cli/node_modules/@webos-tools/cli/bin/ares-package.js -o tv009/package tv009/stage/app tv009/stage/service
rm -rf tv009/extract tv009/packed
mkdir -p tv009/extract tv009/packed
(cd tv009/extract; ar x ../package/*.ipk; tar xzf data.tar.gz)
cp -a tv009/extract/usr/palm/applications/* tv009/packed/app
cp -a tv009/extract/usr/palm/services/* tv009/packed/service
cp tv009/test-{controller,lifecycle,ui}.js tv009/packed/
sha256sum tv009/package/*.ipk
