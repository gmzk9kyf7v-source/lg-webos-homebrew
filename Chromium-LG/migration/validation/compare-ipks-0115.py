"""Measure package deltas and extract only packaged extension files for desktop."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tarfile

sources, evidence = [Path(p) for p in sys.argv[1:]]
evidence.mkdir()
summary = {}
files_by_variant = {}
for variant, app, version in (
    ("blue", "com.local.khronlive", "1.5.6"),
    ("lab", "com.local.khronlive.lab", "0.1.15"),
):
    package = sources / f"{app}_{version}_arm.ipk"
    root = f"usr/palm/applications/{app}/"
    files = {}
    out = evidence / variant
    files_by_variant[variant] = files
    with subprocess.Popen(["ar", "p", package, "data.tar.gz"], stdout=subprocess.PIPE) as archive:
        with tarfile.open(fileobj=archive.stdout, mode="r|gz") as payload:
            for member in payload:
                if not member.isfile() or not member.name.startswith(root):
                    continue
                relative = member.name[len(root):]
                data = payload.extractfile(member).read()
                files[relative] = (len(data), hashlib.sha256(data).hexdigest())
                if relative.startswith("ext/tvtools/"):
                    path = Path(relative).relative_to("ext/tvtools")
                    if path.is_absolute() or ".." in path.parts:
                        raise ValueError("Invalid extension file path")
                    dest = out / path
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(data)
        archive.stdout.read()
        if archive.wait() != 0:
            raise RuntimeError("IPK archive error")
    manifest = json.loads((out / "manifest.json").read_text())
    summary[variant] = {
        "version": version,
        "packageBytes": package.stat().st_size,
        "nativeChromeSHA256": files["browser/chrome"][1],
        "extensionVersion": manifest["version"],
        "extensionBytes": sum(n for k, (n, _) in files.items() if k.startswith("ext/tvtools/")),
        "permissions": manifest["permissions"],
    }

blue, lab = [files_by_variant[v] for v in ("blue", "lab")]
keys = sorted(k for k in blue.keys() | lab.keys() if k.startswith(("browser/", "lib/")) or k == "bin/run")
summary["nativeAndBrowserResourcesIdentical"] = all(blue.get(k) == lab.get(k) for k in keys)
summary["comparedNativeAndResourceFiles"] = len(keys)
summary["nativeAndResourceDifferences"] = [k for k in keys if blue.get(k) != lab.get(k)]
(evidence / "packages.json").write_text(json.dumps(summary, indent=2) + "\n")
print(json.dumps(summary, indent=2))
