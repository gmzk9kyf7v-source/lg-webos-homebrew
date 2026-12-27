#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
HOME=$PWD/tv008/home TMPDIR=$PWD/tv008/tmp node lg-official-lab/cli/node_modules/@webos-tools/cli/bin/ares-package.js -o tv008/package tv008/stage/app tv008/stage/service
rm -rf tv008/extract tv008/packed
mkdir -p tv008/extract tv008/packed
(cd tv008/extract; ar x ../package/*.ipk; tar xzf data.tar.gz)
cp -a tv008/extract/usr/palm/applications/* tv008/packed/app
cp -a tv008/extract/usr/palm/services/* tv008/packed/service
cp tv008/test-{controller,lifecycle,ui}.js tv008/packed/
sha256sum tv008/package/*.ipk
