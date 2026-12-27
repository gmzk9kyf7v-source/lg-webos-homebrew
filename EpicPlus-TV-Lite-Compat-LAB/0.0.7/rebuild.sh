#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
HOME=$PWD/tv007/home TMPDIR=$PWD/tv007/tmp node lg-official-lab/cli/node_modules/@webos-tools/cli/bin/ares-package.js -o tv007/package tv007/stage/app tv007/stage/service
rm -rf tv007/extract tv007/packed
mkdir -p tv007/extract tv007/packed
(cd tv007/extract; ar x ../package/*.ipk; tar xzf data.tar.gz)
cp -a tv007/extract/usr/palm/applications/* tv007/packed/app
cp -a tv007/extract/usr/palm/services/* tv007/packed/service
cp tv007/test-{controller,lifecycle,ui}.js tv007/packed/
sha256sum tv007/package/*.ipk
