#!/usr/bin/env python3
"""Check the actual IPK, including ARM ABI and the pinned native/locale set."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tarfile
import tempfile

if not __debug__:
    raise RuntimeError("Run without -O")

here = Path(__file__).resolve().parent
reference = json.loads((here / "native-1.1.38.json").read_text())
native = reference["native_and_locale"]
stage = Path(sys.argv[1])
ipk = Path(sys.argv[2])
app = "usr/palm/applications/com.local.khronlive.lab/"
files = set()
needed = set()
elf = 0


def inspect_arm(name, data, tmp):
    # ELF32, little endian, EM_ARM, version 5 EABI, soft-float.
    assert data[:7] == b"\x7fELF\x01\x01\x01" and data[18:20] == b"\x28\x00", name
    assert int.from_bytes(data[36:40], "little") & 0xff000600 == 0x05000200, name
    binary = Path(tmp) / "image"
    binary.write_bytes(data)
    dyn = subprocess.check_output(["readelf", "-dW", binary], text=True, env=readelf_env)
    needed.update(re.findall(r"Shared library: \[([^]]+)\]", dyn))
    if name == "browser/chrome":
        for tag in [reference["chromium"], "webos-in-process-storage", "CN_WEBOS_NAV_RECLAIM",
                    "CN_MEDIA_ES_AUDIO", "CN_TV_HDR", "CN_TVTOOLS_MEMORY",
                    "ikkplgnegbekkbamfelhaeahnaddgnma/home.html"]:
            assert tag.encode() in data, tag
    if name == "bin/run":
        for tag in (b"CN_MEDIA_ES_AUDIO", b"CN_MEDIA_HDR", b"CN_NDL_API", b"CN_LOADER_RETRY"):
            assert tag in data, tag


readelf_env = {**os.environ, "LC_ALL": "C"}
with tempfile.TemporaryDirectory() as tmp, subprocess.Popen(
        ["ar", "p", ipk, "data.tar.gz"], stdout=subprocess.PIPE) as archive:
    with tarfile.open(fileobj=archive.stdout, mode="r|gz") as payload:
        for member in payload:
            if member.isdir():
                continue
            assert member.isfile(), member.name
            if not member.name.startswith(app):
                assert member.name == "usr/palm/packages/com.local.khronlive.lab/packageinfo.json"
                continue
            name = member.name[len(app):]
            assert name not in files and ".." not in name.split("/") and not name.startswith("/"), name
            files.add(name)
            data = payload.extractfile(member).read()
            if name in native:
                assert [oct(member.mode), hashlib.sha256(data).hexdigest()] == native[name], name
                if data.startswith(b"\x7fELF"):
                    inspect_arm(name, data, tmp)
                    elf += 1
            elif name == "appinfo.json":
                info = json.loads(data)
                assert info["id"] == "com.local.khronlive.lab" and info["main"] == "bin/run"
                assert info["version"] == json.loads((stage / "launcher/appinfo.json").read_text())["version"]
            else:
                assert data == (stage / "overlay" / name).read_bytes(), name
            del data
    archive.stdout.read()
    assert archive.wait() == 0
overlay = {f.relative_to(stage / "overlay").as_posix() for f in (stage / "overlay").rglob("*") if f.is_file()}
assert files == set(native) | overlay | {"appinfo.json"}
assert elf == 15
assert sorted(n for n in needed if "lib/" + n not in native) == reference["external_sonames"]
print(f"PASS IPK {info['version']}: {elf} ARM ELF32 EABI5, {len(native)} pinned files, "
      f"{len(reference['external_sonames'])} external SONAMEs; Chromium {reference['chromium']} (static only)")
