#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash tv027/assemble.sh
node -e 'const fs=require("fs"),t=require("./lg-official-lab/cli/node_modules/@webos-tools/cli/node_modules/terser");t.minify(fs.readFileSync("tv027/buffer/buffer-control.js","utf8"),{ecma:2017,compress:{passes:2,unsafe:false},mangle:true}).then(r=>{if(!r.code)throw Error("buffer compilation");for(const f of ["tv027/stage/service/buffer-script.js","tv027/stage/app/webOSUserScripts/bufferScript.js"])fs.writeFileSync(f,r.code+"\n");}).catch(e=>{console.error(e);process.exitCode=1;})'
node --check tv027/stage/service/buffer-script.js
HOME=$PWD/tv027/home TMPDIR=$PWD/tv027/tmp node lg-official-lab/cli/node_modules/@webos-tools/cli/bin/ares-package.js --no-minify -o tv027/package tv027/stage/app tv027/stage/service
rm -rf tv027/extract tv027/packed
mkdir -p tv027/extract tv027/packed
(cd tv027/extract; ar x ../package/*.ipk; tar xzf data.tar.gz)
cp -a tv027/extract/usr/palm/applications/* tv027/packed/app
cp -a tv027/extract/usr/palm/services/* tv027/packed/service
cp tv027/test-{controller,lifecycle,ui}.js tv027/packed/
sha256sum tv027/package/*.ipk
