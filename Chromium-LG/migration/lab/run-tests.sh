#!/bin/bash
set -euo pipefail
BASE=$(realpath "$1")
LAB=$(realpath "$2")
PREVIOUS=$(realpath "$3")
PREVIOUS154=$(realpath "$4")
HERE=$(cd "$(dirname "$0")" && pwd)
python3 "$HERE/verify.py" "$BASE" "$LAB"
python3 "$HERE/startup-test.py" "$LAB"
python3 "$HERE/measure-test.py"
node "$HERE/hardware-test.js" "$LAB"
node "$HERE/maintenance-test.js" "$LAB"
node "$HERE/memory-profile-test.js" "$LAB"
node "$HERE/mutation-test.js" "$LAB"
node "$HERE/trust-test.js" "$LAB"
node "$HERE/options-test.js" "$LAB"
node "$HERE/screen-test.js" "$LAB"
node "$HERE/home-test.js" "$LAB"
node "$HERE/newtab-test.js" "$LAB"
node "$HERE/vod-ranges.js" "$LAB"
node "$HERE/config-test.js" "$LAB"
cd "$LAB"
for f in overlay/ext/tvtools/*.js launcher/app.js; do node --check "$f"; done
for test in test background bridge-100 refinement-110 vod-130 vod-long vod-diagnostic auto-vod-140 live view backup pointer fault-080 efficiency-090 refinement-151 regression-153 http-154 regression-155 worker-155; do
  echo "=== $test"; node "tests/$test.js"
done
node tests/performance-154.js "$PREVIOUS/overlay/ext/tvtools"
python3 tests/refinement-150.py
if command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null; then
  python3 tests/hls-origin-lab.py --self-test
else
  echo '::warning::Runner lacks FFmpeg; HLS synthetic fixture passed in local Linux test, not repeated in CI.'
fi
python3 "$HERE/hevc-range-fixture.py"
sh -n overlay/bin/run.sh
sh -n overlay/bin/lab-options.sh
python3 -m py_compile repack.py
# The stable update suite requires exact stable version metadata and the
# original startup code. Run it unmodified, then assert our staging reused
# the byte-identical swap block above.
cd "$BASE"
KL_PREVIOUS_ROOT="$PREVIOUS154" python3 tests/upgrade.py
cd "$LAB"
node launcher/launcher.test.js
python3 launcher/build.py
python3 - <<'PY'
import json,tarfile,subprocess,io,pathlib
p=pathlib.Path('com.local.epicplus.tv.lab_0.1.16_all.ipk')
with tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['ar','p',str(p),'data.tar.gz'])),mode='r:gz') as f:
    prefix='usr/palm/applications/com.local.epicplus.tv.lab/'
    info=json.load(f.extractfile(prefix+'appinfo.json'))
    assert info['id']=='com.local.epicplus.tv.lab' and info['version']=='0.1.16'
    assert b"browser='com.local.khronlive.lab'" in f.extractfile(prefix+'app.js').read()
    for name in ('icon.png','largeIcon.png'):
        assert f.extractfile(prefix+name).read()==pathlib.Path('launcher',name).read_bytes()
    assert all('/com.local.epicplus.tv/' not in m.name and '/com.local.khronlive/' not in m.name for m in f)
print('PASS: optional companion package targets LAB only')
PY
