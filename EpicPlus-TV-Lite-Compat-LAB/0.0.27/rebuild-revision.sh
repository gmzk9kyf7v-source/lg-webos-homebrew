#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Revision only replaces the separate buffer script; preserve original core byte for byte.
node -e 'const fs=require("fs"),t=require("./lg-official-lab/cli/node_modules/@webos-tools/cli/node_modules/terser");t.minify(fs.readFileSync("tv027r2/buffer/buffer-control.js","utf8"),{ecma:2017,compress:{passes:2,unsafe:false},mangle:true}).then(r=>{if(!r.code)throw Error("buffer compilation");for(const f of ["tv027r2/stage/service/buffer-script.js","tv027r2/stage/app/webOSUserScripts/bufferScript.js"])fs.writeFileSync(f,r.code+"\n");}).catch(e=>{console.error(e);process.exitCode=1;})'
node --check tv027r2/stage/service/buffer-script.js
cmp tv027/packed/service/early-script.js tv027r2/stage/service/early-script.js
HOME=$PWD/tv027r2/home TMPDIR=$PWD/tv027r2/tmp node lg-official-lab/cli/node_modules/@webos-tools/cli/bin/ares-package.js --no-minify -o tv027r2/package tv027r2/stage/app tv027r2/stage/service
rm -rf tv027r2/extract tv027r2/packed
mkdir -p tv027r2/extract tv027r2/packed
(cd tv027r2/extract; ar x ../package/*.ipk; tar xzf data.tar.gz)
cp -a tv027r2/extract/usr/palm/applications/* tv027r2/packed/app
cp -a tv027r2/extract/usr/palm/services/* tv027r2/packed/service
cp tv027r2/test-{controller,lifecycle,ui}.js tv027r2/packed/
cat tv027r2/packed/service/early-script.js tv027r2/packed/service/buffer-script.js > tv027r2/tmp/both.js
sha256sum tv027r2/package/*.ipk
