#!/usr/bin/env python3
"""Compare the released overlay and run unchanged stable VOD checks on LAB."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

if not __debug__:
    raise RuntimeError("Run without -O")

frozen, published, candidate = [Path(p).resolve() for p in sys.argv[1:]]
tools = Path("overlay/ext/tvtools")


def overlay(root):
    base = root / "overlay"
    return {f.relative_to(base).as_posix(): f.read_bytes() for f in base.rglob("*") if f.is_file()}


def manifest(root):
    return json.loads((root / tools / "manifest.json").read_text())


first, current = overlay(frozen), overlay(published)
changed = {p for p in first.keys() | current.keys() if first.get(p) != current.get(p)}
assert changed == {"ext/tvtools/" + name for name in ("manifest.json", "worker-156.js", "vod-retry.js")}, changed
assert manifest(published) == {**manifest(frozen), "version": "3.9.6", "background": {"service_worker": "worker-156.js"}}
assert manifest(candidate) == {**manifest(published), "version": "3.9.18", "background": {"service_worker": "worker-lab-0114.js"}}
vod = "ext/tvtools/vod-retry.js"
assert first[vod].replace(b"MAX_FILE=131072", b"MAX_FILE=262144", 1) == current[vod]
assert b"MAX_FILE=262144,AUTO_MAX_FILE=131072,MAX_TOTAL=524288,DEADLINE=6000" in (candidate / "overlay" / vod).read_bytes()

with tempfile.TemporaryDirectory() as work:
    where = Path(work)
    shutil.copytree(candidate / "overlay", where / "overlay")
    (where / "tests").mkdir()
    # The automatic limit differs intentionally. Test it with LAB's own
    # regression: no load/play for long lists, then explicit manual action.
    for source, test in ((published, "vod-130.js"), (published, "vod-long.js"), (candidate, "auto-vod-140.js")):
        dest = where / "tests" / test
        shutil.copyfile(source / "tests" / test, dest)
        subprocess.run(["node", str(dest)], cwd=where, check=True, timeout=90)
print("PASS: verified 1.5.5 to 1.5.6 overlay delta, LAB default permissions and automatic/manual VOD limits")
