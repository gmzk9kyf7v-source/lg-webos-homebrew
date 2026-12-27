#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
HOME=$PWD/tv006/home TMPDIR=$PWD/tv006/tmp node lg-official-lab/cli/node_modules/@webos-tools/cli/bin/ares-package.js -o tv006/package tv006/stage/app tv006/stage/service
rm -rf tv006/extract tv006/packed
mkdir -p tv006/extract tv006/packed
(cd tv006/extract; ar x ../package/*.ipk; tar xzf data.tar.gz)
cp -a tv006/extract/usr/palm/applications/* tv006/packed/app
cp -a tv006/extract/usr/palm/services/* tv006/packed/service
cp tv006/test-{controller,lifecycle,ui}.js tv006/packed/
sha256sum tv006/package/*.ipk
