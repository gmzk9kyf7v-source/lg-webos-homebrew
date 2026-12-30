#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Rebuild the separately compiled compatibility and buffer scripts.
node -e 'const fs=require("fs"),t=require("./lg-official-lab/cli/node_modules/@webos-tools/cli/node_modules/terser");t.minify(fs.readFileSync("tv027r3/buffer/buffer-control.js","utf8"),{ecma:2017,compress:{passes:2,unsafe:false},mangle:true}).then(r=>{if(!r.code)throw Error("buffer compilation");for(const f of ["tv027r3/stage/service/buffer-script.js","tv027r3/stage/app/webOSUserScripts/bufferScript.js"])fs.writeFileSync(f,r.code+"\n");}).catch(e=>{console.error(e);process.exitCode=1;})'
node --check tv027r3/stage/service/buffer-script.js
node tv027r3/compact.js
HOME=$PWD/tv027r3/home TMPDIR=$PWD/tv027r3/tmp node lg-official-lab/cli/node_modules/@webos-tools/cli/bin/ares-package.js --no-minify -o tv027r3/package tv027r3/stage/app tv027r3/stage/service
rm -rf tv027r3/extract tv027r3/packed
mkdir -p tv027r3/extract tv027r3/packed
(cd tv027r3/extract; ar x ../package/*.ipk; tar xzf data.tar.gz)
cp -a tv027r3/extract/usr/palm/applications/* tv027r3/packed/app
cp -a tv027r3/extract/usr/palm/services/* tv027r3/packed/service
cp tv027r3/test-{controller,lifecycle,ui}.js tv027r3/packed/
cat tv027r3/packed/service/early-script.js tv027r3/packed/service/buffer-script.js > tv027r3/tmp/both.js
sha256sum tv027r3/package/*.ipk
