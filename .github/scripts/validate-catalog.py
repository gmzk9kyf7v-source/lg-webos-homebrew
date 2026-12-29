"""Validate the active Homebrew catalog and the packages it actually publishes."""
import hashlib
import json
import pathlib
import re
import subprocess
import tarfile
import tempfile
import urllib.request
from urllib.parse import unquote

OWNER_REPO = "gmzk9kyf7v-source/lg-webos-homebrew"
RAW = "https://raw.githubusercontent.com/" + OWNER_REPO + "/main/"
RELEASES = "https://github.com/" + OWNER_REPO + "/releases/download/"
BROWSER = "com.local.khronlive.lab"
LAUNCHER = "com.local.epicplus.tv.lab"
EPIC_LG = "com.local.epicplus.tv.lite.compatservice"
EPIC_LG_REFINE = EPIC_LG + ".refine"
ACTIVE = {BROWSER, LAUNCHER, EPIC_LG, EPIC_LG_REFINE}
RETIRED = {"com.local.khronlive", "com.local.epicplus.tv", "com.local.epicplus.tv.lite"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def raw_path(root, url):
    require(isinstance(url, str) and url.startswith(RAW), f"Invalid catalog file URL: {url}")
    path = unquote(url[len(RAW):])
    parts = path.split("/")
    require(all(p not in ("", ".", "..") for p in parts) and not any(c in path for c in ("?", "#", "\\", "\x00")), f"Invalid repository path: {path}")
    result = root.joinpath(*parts)
    require(result.is_file(), f"Missing catalog file: {path}")
    return result


def read_catalog(root):
    catalog = json.loads((root / "repo.json").read_text(encoding="utf-8"))
    packages = catalog["packages"]
    ids = [entry["id"] for entry in packages]
    require(len(ids) == len(set(ids)) == catalog["paging"]["count"] == catalog["paging"]["itemsTotal"],
            "Catalog count/itemsTotal or duplicate IDs do not agree")
    require(catalog["paging"]["page"] == catalog["paging"]["maxPage"] == 1, "Invalid single-page catalog")
    require(ACTIVE <= set(ids), f"Missing active apps: {sorted(ACTIVE - set(ids))}")
    require(not RETIRED & set(ids), f"Retired apps in active catalog: {sorted(RETIRED & set(ids))}")
    manifests = {}
    for entry in packages:
        app = entry["id"]
        manifest = json.loads(raw_path(root, entry["manifestUrl"]).read_text(encoding="utf-8"))
        require(manifest["id"] == app and manifest["title"] == entry["title"], f"{app}: manifest ID/title mismatch")
        require(manifest["iconUri"] == entry["iconUri"], f"{app}: manifest icon mismatch")
        raw_path(root, entry["iconUri"])
        require(isinstance(manifest["rootRequired"], bool), f"{app}: invalid rootRequired")
        require(isinstance(manifest["ipkSize"], int) and not isinstance(manifest["ipkSize"], bool) and manifest["ipkSize"] > 0,
                f"{app}: invalid package size")
        require(re.fullmatch(r"[a-f0-9]{64}", manifest["ipkHash"]["sha256"]) is not None, f"{app}: invalid SHA-256")
        manifests[app] = manifest
    return manifests


def verify_ipk(file, manifest, icon, kind):
    app, version = manifest["id"], manifest["version"]
    digest = hashlib.sha256()
    size = 0
    with file.open("rb") as stream:
        while chunk := stream.read(1024 * 1024):
            digest.update(chunk)
            size += len(chunk)
    require(size == manifest["ipkSize"] and digest.hexdigest() == manifest["ipkHash"]["sha256"],
            f"{app}: IPK size or SHA-256 mismatch")
    require(subprocess.check_output(["ar", "t", str(file)]).decode().splitlines() ==
            ["debian-binary", "control.tar.gz", "data.tar.gz"], f"{app}: invalid IPK archive")
    prefix = "usr/palm/applications/" + app + "/"
    with tempfile.TemporaryFile() as raw:
        subprocess.run(["ar", "p", str(file), "data.tar.gz"], stdout=raw, check=True)
        raw.seek(0)
        with tarfile.open(fileobj=raw, mode="r:gz") as archive:
            a = json.load(archive.extractfile(prefix + "appinfo.json"))
            pkg = json.load(archive.extractfile("usr/palm/packages/" + app + "/packageinfo.json"))
            require(a["id"] == pkg["id"] == app and a["version"] == pkg["version"] == version
                    and a["type"] == kind and a["title"] == manifest["title"], f"{app}: packaged metadata mismatch")
            require(archive.extractfile(prefix + "icon.png").read() == icon.read_bytes(), f"{app}: packaged icon mismatch")
            require(all("/com.local.khronlive/" not in n and "/com.local.epicplus.tv/" not in n
                        for n in archive.getnames()), f"{app}: retired app included in package")
            if app == BROWSER:
                require(a["iconColor"] == "#000000", f"{app}: incorrect LAB icon color")
            elif app == LAUNCHER:
                require(b"browser='com.local.khronlive.lab'" in archive.extractfile(prefix + "app.js").read(),
                        f"{app}: launcher targets wrong browser")
            elif app in (EPIC_LG, EPIC_LG_REFINE):
                service = app + ".bridge"
                require(pkg["services"] == [service], f"{app}: package service mismatch")
                sp = "usr/palm/services/" + service + "/"
                sm = json.load(archive.extractfile(sp + "package.json"))
                require(sm["name"] == service and sm["version"] == version, f"{app}: service metadata mismatch")
    print("Verified", app, version, size, digest.hexdigest(), flush=True)


def validate_active(root, manifests, download=urllib.request.urlopen):
    for app, kind, folder in [(BROWSER, "native", "EpicLive-LAB"), (LAUNCHER, "web", "EpicPlus-TV-LAB"),
                              (EPIC_LG, "web", "EpicPlus-TV-Lite-Compat-LAB"),
                              (EPIC_LG_REFINE, "web", "EpicPlus-TV-Lite-Compat-LAB")]:
        m = manifests[app]
        version = m["version"]
        require(re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version) is not None, f"{app}: invalid version")
        require(m["type"] == kind and m["rootRequired"] is False, f"{app}: incorrect type or root requirement")
        if app in (EPIC_LG, EPIC_LG_REFINE):
            require(m["title"] == ("Epic+LG" if app == EPIC_LG else "Epic+LG " + version), f"{app}: incorrect title")
            require(m["iconUri"] == RAW + folder + "/" + version + "/app/icon.png", f"{app}: incorrect icon URL")
            require(m["ipkUrl"] in (RAW + "Epic%2BLG_" + version + "_all.ipk", RAW + "Epic+LG_" + version + "_all.ipk"),
                    f"{app}: incorrect package URL")
            verify_ipk(raw_path(root, m["ipkUrl"]), m, raw_path(root, m["iconUri"]), kind)
        else:
            require("LAB" in m["title"], f"{app}: incorrect LAB title")
            expected = RELEASES + "epic-lab-v" + version + "/" + app + "_" + version + ("_arm.ipk" if kind == "native" else "_all.ipk")
            require(m["ipkUrl"] == expected, f"{app}: incorrect release URL")
            require(m["iconUri"] == RAW + folder + "/icon-" + version + ".png", f"{app}: incorrect icon URL")
            with tempfile.TemporaryDirectory() as d:
                file = pathlib.Path(d, "package.ipk")
                size = 0
                with download(expected, timeout=120) as stream, file.open("wb") as out:
                    while chunk := stream.read(1024 * 1024):
                        size += len(chunk)
                        require(size <= m["ipkSize"], f"{app}: release exceeds declared size")
                        out.write(chunk)
                verify_ipk(file, m, raw_path(root, m["iconUri"]), kind)


if __name__ == "__main__":
    root = pathlib.Path(".")
    validate_active(root, read_catalog(root))
    print("Active Homebrew catalog verified; retired Lite not listed.")
