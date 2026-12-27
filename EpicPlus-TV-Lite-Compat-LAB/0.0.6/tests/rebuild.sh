#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
HOME=$PWD/tv006ui/home TMPDIR=$PWD/tv006ui/tmp node lg-official-lab/cli/node_modules/@webos-tools/cli/bin/ares-package.js -o tv006ui/package tv006ui/stage/app tv006ui/stage/service
rm -rf tv006ui/extract tv006ui/packed
mkdir -p tv006ui/extract tv006ui/packed
(cd tv006ui/extract; ar x ../package/*.ipk; tar xzf data.tar.gz)
cp -a tv006ui/extract/usr/palm/applications/* tv006ui/packed/app
cp -a tv006ui/extract/usr/palm/services/* tv006ui/packed/service
cp tv006ui/test-{controller,lifecycle,ui}.js tv006ui/packed/
sha256sum tv006ui/package/*.ipk
