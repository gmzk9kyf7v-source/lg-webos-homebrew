"""Verify the exact LAB release inputs before making the catalog visible."""
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tarfile

if not __debug__:
    raise RuntimeError("Run without -O")

directory = Path(sys.argv[1])
expected = {
    "com.local.khronlive.lab": (
        "arm", "native", "Epic Live LAB", 118660746,
        "fcecef4ca1738b07ad8f4ad3d8a54a4a66676f164b6375cb90b92322569f5f74",
    ),
    "com.local.epicplus.tv.lab": (
        "all", "web", "Epic+ TV LAB", 9106,
        "78d6dda77b586c49268a1fcc0835bd09bdfcfb1e4d904edc7c276d2f661675da",
    ),
}
version = "0.1.15"
sums = {}
for app, (arch, kind, title, size, digest) in expected.items():
    file = directory / f"{app}_{version}_{arch}.ipk"
    assert file.stat().st_size == size, file
    with file.open("rb") as f:
        assert hashlib.file_digest(f, "sha256").hexdigest() == digest, file
    sums[file.name] = digest
    prefix = f"usr/palm/applications/{app}/"
    assert subprocess.check_output(["ar", "t", file]).split() == [
        b"debian-binary", b"control.tar.gz", b"data.tar.gz"]
    ctrl = subprocess.check_output(["ar", "p", file, "control.tar.gz"])
    with tarfile.open(fileobj=io.BytesIO(ctrl), mode="r:gz") as control:
        [member] = [m for m in control if m.isfile() and m.name.removeprefix("./") == "control"]
        fields = dict(line.split(": ", 1) for line in control.extractfile(member).read().decode().splitlines() if ": " in line)
        assert [fields[k] for k in ("Package", "Version", "Architecture")] == [app, version, arch]
    appinfo_ok = package_ok = launcher_ok = False
    with subprocess.Popen(["ar", "p", file, "data.tar.gz"], stdout=subprocess.PIPE) as archive:
        with tarfile.open(fileobj=archive.stdout, mode="r|gz") as payload:
            for entry in payload:
                if entry.isdir():
                    continue
                assert entry.isfile(), entry.name
                if entry.name == prefix + "appinfo.json":
                    info = json.load(payload.extractfile(entry))
                    assert [info[k] for k in ("id", "version", "type", "title")] == [app, version, kind, title]
                    if kind == "native":
                        assert info["iconColor"] == "#000000"
                    appinfo_ok = True
                elif entry.name == f"usr/palm/packages/{app}/packageinfo.json":
                    meta = json.load(payload.extractfile(entry))
                    assert [meta[k] for k in ("id", "version")] == [app, version]
                    package_ok = True
                elif entry.name == prefix + "app.js" and kind == "web":
                    assert b"browser='com.local.khronlive.lab'" in payload.extractfile(entry).read()
                    launcher_ok = True
                else:
                    assert entry.name.startswith(prefix), entry.name
        archive.stdout.read()
        assert archive.wait() == 0
    assert appinfo_ok and package_ok and (kind == "native" or launcher_ok)
    print("Verified", file.name, size, digest)

recorded = {name: digest for digest, name in (line.split() for line in (directory / "SHA256SUMS").read_text().splitlines())}
assert sums == recorded
assert {p.name for p in directory.iterdir()} == set(sums) | {"SHA256SUMS", "build-info.json", "locale-info.json"}
info = json.loads((directory / "build-info.json").read_text())
assert info["id"] == "com.local.khronlive.lab" and info["version"] == version
assert info["upstreamVersion"] == "1.1.38" and info["nativeEngineUnchanged"] is True
