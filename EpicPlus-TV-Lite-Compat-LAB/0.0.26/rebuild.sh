#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash tv026/assemble.sh
HOME=$PWD/tv026/home TMPDIR=$PWD/tv026/tmp node lg-official-lab/cli/node_modules/@webos-tools/cli/bin/ares-package.js -o tv026/package tv026/stage/app tv026/stage/service
rm -rf tv026/extract tv026/packed
mkdir -p tv026/extract tv026/packed
(cd tv026/extract; ar x ../package/*.ipk; tar xzf data.tar.gz)
cp -a tv026/extract/usr/palm/applications/* tv026/packed/app
cp -a tv026/extract/usr/palm/services/* tv026/packed/service
cp tv026/test-{controller,lifecycle,ui}.js tv026/packed/
sha256sum tv026/package/*.ipk
