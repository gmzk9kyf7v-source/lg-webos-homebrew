"""Read-only validation of the real files advertised by Homebrew.

Version numbers come from each manifest; only changes to the set of approved
apps, publication refs, or naming conventions require a policy change.
No packaged scripts are executed, extracted into the repository, or modified.
"""
import hashlib
import io
import json
import pathlib
import re
import subprocess
import tarfile
import tempfile
import time
import urllib.error
import urllib.request
import zipfile
from urllib.parse import unquote, urlsplit

OWNER_REPO = "gmzk9kyf7v-source/lg-webos-homebrew"
RAW = "https://raw.githubusercontent.com/" + OWNER_REPO + "/"
BLOB = "https://github.com/" + OWNER_REPO + "/blob/"
FOLDER = "EpicPlus-TV-Lite-Compat-LAB"
POLICY = pathlib.Path(__file__).with_name("active-catalog-policy.json")
JSON_LIMIT = 256 * 1024
ICON_LIMIT = 4 * 1024 * 1024
IPK_LIMIT = 64 * 1024 * 1024
SOURCE_LIMIT = 128 * 1024 * 1024
UNPACKED_LIMIT = 256 * 1024 * 1024
MAX_MEMBERS = 10000
VERSION = r"[0-9]+\.[0-9]+\.[0-9]+"
APP_ID = r"com\.[a-z0-9]+(?:\.[a-z0-9]+)+"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def strict_json(data):
    def pairs(items):
        result = {}
        for key, value in items:
            require(key not in result, f"Duplicate JSON key: {key}")
            result[key] = value
        return result

    return json.loads(data, object_pairs_hook=pairs)


def safe_path(path):
    require(isinstance(path, str) and path and not any(
        c in path for c in ("?", "#", "\\", "\x00", "%", ":")
    ) and all(p not in ("", ".", "..") for p in path.split("/"))
            and not any(ord(c) < 32 or ord(c) == 127 for c in path),
            f"Invalid repository or archive path: {path!r}")
    return path


def checked_url(url, ref, expected, base=RAW):
    require(isinstance(url, str) and url.startswith(base),
            f"Invalid catalog file URL: {url!r}")
    require(not any(ord(c) <= 32 or ord(c) == 127 for c in url),
            f"Invalid characters in URL: {url!r}")
    parts = urlsplit(url)
    require(not parts.query and not parts.fragment and parts.username is None
            and parts.password is None and parts.port is None,
            f"Unexpected URL query, fragment, credentials or port: {url!r}")
    relative = url[len(base):]
    require(not re.search(r"%(?![0-9a-fA-F]{2})|%2f|%5c", relative, re.I),
            f"Invalid URL escape: {url!r}")
    decoded = safe_path(unquote(relative, errors="strict"))
    require(decoded == ref + "/" + expected,
            f"Wrong publication ref or path: {url!r}; expected {ref}/{expected}")
    return url


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError(f"Unexpected redirect from {req.full_url} to {newurl}")


def download(url, limit, *, opener=None, sleep=time.sleep):
    """Get exact public raw bytes, with bounded retries for transient failures."""
    if opener is None:
        opener = urllib.request.build_opener(NoRedirect())
    require(url.startswith(RAW), f"Refusing non-repository download: {url!r}")
    req = urllib.request.Request(url, headers={
        "User-Agent": "Epic-Homebrew-catalog-validator/2",
        "Accept-Encoding": "identity",
        "Cache-Control": "no-cache",
    })
    for attempt in range(3):
        try:
            with opener.open(req, timeout=20) as response:
                require(response.geturl() == url and response.status == 200,
                        f"Unexpected response for {url}")
                length = response.headers.get("Content-Length")
                if length is not None:
                    require(length.isdecimal() and int(length) <= limit,
                            f"File exceeds allowed size: {url}")
                data = response.read(limit + 1)
                require(len(data) <= limit, f"File exceeds allowed size: {url}")
                if length is not None:
                    require(len(data) == int(length), f"Incomplete download: {url}")
                return data
        except urllib.error.HTTPError as error:
            if error.code not in (404, 408, 429, 500, 502, 503, 504) or attempt == 2:
                raise
            print(f"Retry {attempt + 1}/2: HTTP {error.code} for {url}", flush=True)
        except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
            if attempt == 2:
                raise
            print(f"Retry {attempt + 1}/2: {error} for {url}", flush=True)
        sleep(2 ** attempt)
    raise AssertionError("unreachable")


def validate_policy(policy):
    active, retired = policy["active"], policy["retired"]
    require(isinstance(active, dict) and active, "No approved active applications")
    require(isinstance(retired, list) and len(retired) == len(set(retired)),
            "Invalid retired-app policy")
    require(all(re.fullmatch(APP_ID, app) for app in [*active, *retired]),
            "Invalid application ID in policy")
    require(not set(active) & set(retired), "Active and retired policies overlap")
    for app, config in active.items():
        require(re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]*", config["ref"])
                and ".." not in config["ref"] and not config["ref"].endswith("."),
                f"{app}: invalid publication ref")
        for field, pattern in (("titleSuffix", r"(?: [A-Z][A-Z0-9-]*)?"),
                               ("iconSuffix", r"(?:-[A-Z][A-Z0-9-]*)?"),
                               ("fileSuffix", r"(?:_[A-Z][A-Z0-9-]*)?")):
            require(re.fullmatch(pattern, config[field]), f"{app}: invalid {field}")
        require(config.get("fileNaming", "display") in ("display", "appId"),
                f"{app}: invalid fileNaming policy")
    return active, set(retired)


def package_basename(app, version, config):
    """Use a URL-safe package name for new publications, retain legacy support."""
    if config.get("fileNaming", "display") == "appId":
        return app + "_" + version
    return "Epic+LG_" + version + config["fileSuffix"]


def archive_members(archive, context):
    members = {}
    total = 0
    for member in archive:
        name = safe_path(member.name)
        require(name not in members, f"{context}: duplicate archive entry {name}")
        require(member.isfile() or member.isdir(), f"{context}: unsafe archive entry {name}")
        total += member.size
        require(total <= UNPACKED_LIMIT and len(members) < MAX_MEMBERS,
                f"{context}: archive exceeds safety limit")
        members[name] = member
    return members


def read_member(archive, members, path, limit=JSON_LIMIT):
    require(path in members and members[path].isfile(), f"Missing regular package file: {path}")
    require(members[path].size <= limit, f"Package file exceeds limit: {path}")
    with archive.extractfile(members[path]) as stream:
        return stream.read(limit + 1)


def ar_read(file, member):
    return subprocess.check_output(["ar", "p", str(file), member], timeout=30)


def verify_legacy_tv_wrapper(data):
    """Match SDK-compatible AR metadata; no epoch-zero headers or GNU extensions."""
    require(data[:8] == b"!<arch>\n", "Invalid AR signature")
    pos = 8
    for name in ("debian-binary", "control.tar.gz", "data.tar.gz"):
        header = data[pos:pos+60]
        require(len(header) == 60 and header[58:60] == b"`\n",
                "Invalid AR member header")
        require(header[:16].decode("ascii").strip() == name,
                "Non-SDK AR member name")
        try:
            timestamp = int(header[16:28])
            size = int(header[48:58])
            mode = int(header[40:48], 8)
        except ValueError as exc:
            raise ValueError("Invalid AR member metadata") from exc
        require(timestamp >= 946684800 and mode == 0o100644,
                "Incompatible AR timestamp or mode")
        require(size >= 0 and pos + 60 + size <= len(data),
                "Invalid AR member size")
        pos += 60 + size + size % 2
    require(pos == len(data), "Unexpected AR data")


def verify_ustar_members(archive, members):
    for member in members.values():
        require(member.mtime >= 946684800, "Incompatible TAR member timestamp")
        archive.fileobj.seek(member.offset + 257)
        require(archive.fileobj.read(8) == b"ustar\x0000",
                "Incompatible TAR dialect (expected USTAR)")


def verify_ipk(data, manifest, icon, retired, legacy_tv=False):
    app, version = manifest["id"], manifest["version"]
    digest = hashlib.sha256(data).hexdigest()
    require(len(data) == manifest["ipkSize"] and digest == manifest["ipkHash"]["sha256"],
            f"{app}: IPK size or SHA-256 mismatch")
    if legacy_tv:
        verify_legacy_tv_wrapper(data)
    with tempfile.TemporaryDirectory(prefix="verify-homebrew-") as directory:
        file = pathlib.Path(directory) / "package.ipk"
        file.write_bytes(data)
        require(subprocess.check_output(["ar", "t", str(file)], timeout=30).decode().splitlines()
                == ["debian-binary", "control.tar.gz", "data.tar.gz"], f"{app}: invalid IPK archive")
        require(ar_read(file, "debian-binary") == b"2.0\n", f"{app}: invalid IPK format version")
        with tarfile.open(fileobj=io.BytesIO(ar_read(file, "control.tar.gz")), mode="r:gz") as archive:
            members = archive_members(archive, app)
            if legacy_tv:
                verify_ustar_members(archive, members)
            fields = {}
            for line in read_member(archive, members, "control").decode().splitlines():
                if ": " in line and not line.startswith((" ", "\t")):
                    key, value = line.split(": ", 1)
                    require(key not in fields, f"{app}: duplicate control field {key}")
                    fields[key] = value
            require(fields.get("Package") == app and fields.get("Version") == version
                    and fields.get("Architecture") == "all"
                    and fields.get("webOS-Package-Format-Version") == "2",
                    f"{app}: IPK control metadata mismatch")
        with tarfile.open(fileobj=io.BytesIO(ar_read(file, "data.tar.gz")), mode="r:gz") as archive:
            members = archive_members(archive, app)
            if legacy_tv:
                verify_ustar_members(archive, members)
            service = app + ".bridge"
            roots = {"applications": app, "packages": app, "services": service}
            for name in members:
                parts = name.split("/")
                if len(parts) >= 4 and parts[:2] == ["usr", "palm"]:
                    require(parts[2] in roots and parts[3] == roots[parts[2]],
                            f"{app}: unexpected application, package or service: {name}")
                    require(parts[3] not in retired, f"{app}: retired app included: {name}")
                else:
                    require(name in ("usr", "usr/palm", *("usr/palm/" + key for key in roots))
                            and members[name].isdir(), f"{app}: unexpected package path: {name}")
            prefix = "usr/palm/applications/" + app + "/"
            sp = "usr/palm/services/" + service + "/"
            a = strict_json(read_member(archive, members, prefix + "appinfo.json"))
            pkg = strict_json(read_member(archive, members, "usr/palm/packages/" + app + "/packageinfo.json"))
            require(a["id"] == pkg["id"] == pkg["app"] == app
                    and a["version"] == pkg["version"] == version
                    and a["type"] == manifest["type"] == "web"
                    and a["title"] == manifest["title"], f"{app}: packaged metadata mismatch")
            require(a["icon"] == "icon.png" and
                    read_member(archive, members, prefix + "icon.png", ICON_LIMIT) == icon,
                    f"{app}: packaged icon mismatch")
            require(prefix + safe_path(a["main"]) in members and
                    members[prefix + a["main"]].isfile(), f"{app}: missing application entry point")
            require(pkg["services"] == [service], f"{app}: package service mismatch")
            sm = strict_json(read_member(archive, members, sp + "package.json"))
            sd = strict_json(read_member(archive, members, sp + "services.json"))
            require(sm["name"] == sd["id"] == service and sm["version"] == version
                    and len(sd["services"]) == 1 and sd["services"][0]["name"] == service,
                    f"{app}: service metadata mismatch")
            require(sp + safe_path(sm["main"]) in members and
                    members[sp + sm["main"]].isfile(), f"{app}: missing service entry point")
            commands = sd["services"][0]["commands"]
            names = [c["name"] for c in commands]
            require(set(names) >= {"prepare", "stop"} and len(names) == len(set(names))
                    and all(c["public"] is False for c in commands),
                    f"{app}: service commands must remain private")
    print("Verified", app, version, len(data), digest, flush=True)


def validate(catalog, policy, fetch=download):
    approved, retired = validate_policy(policy)
    entries = catalog["packages"]
    require(isinstance(entries, list), "Invalid package list")
    ids = [entry["id"] for entry in entries]
    paging = catalog["paging"]
    require(all(type(paging[k]) is int for k in ("page", "maxPage", "count", "itemsTotal"))
            and len(ids) == len(set(ids)) == paging["count"] == paging["itemsTotal"],
            "Catalog count/itemsTotal or duplicate IDs do not agree")
    require(paging["page"] == paging["maxPage"] == 1, "Invalid single-page catalog")
    require(not retired & set(ids), f"Retired apps in active catalog: {sorted(retired & set(ids))}")
    require(set(ids) == set(approved),
            f"Active-app policy mismatch; missing={sorted(set(approved) - set(ids))}, "
            f"unexpected={sorted(set(ids) - set(approved))}")
    results = []
    for entry in entries:
        app = entry["id"]
        config = approved[app]
        ref = config["ref"]
        # The manifest filename must carry a numeric version; check both the
        # filename and its contents, not a hard-coded release number.
        url = entry["manifestUrl"]
        require(isinstance(url, str) and url.startswith(RAW), f"{app}: invalid manifest URL")
        path = unquote(urlsplit(url).path, errors="strict")
        match = re.fullmatch("/" + re.escape(OWNER_REPO + "/" + ref + "/" + app + "_")
                             + "(" + VERSION + r")\.manifest\.json", path)
        require(match is not None, f"{app}: wrong manifest filename or publication ref")
        version = match.group(1)
        checked_url(url, ref, app + "_" + version + ".manifest.json")
        m = strict_json(fetch(url, JSON_LIMIT))
        expected_title = "Epic+LG " + version + config["titleSuffix"]
        require(m["id"] == app and m["version"] == version
                and m["title"] == entry["title"] == expected_title,
                f"{app}: manifest ID/title/version mismatch")
        require(m["type"] == "web" and m["rootRequired"] is False,
                f"{app}: incorrect type or root requirement")
        require(m["iconUri"] == entry["iconUri"], f"{app}: manifest icon mismatch")
        icon_url = checked_url(m["iconUri"], ref,
                              FOLDER + "/" + version + config["iconSuffix"] + "/app/icon.png")
        basename = package_basename(app, version, config)
        ipk_url = checked_url(m["ipkUrl"], ref, basename + "_all.ipk")
        require(type(m["ipkSize"]) is int and 0 < m["ipkSize"] <= IPK_LIMIT,
                f"{app}: invalid package size")
        require(re.fullmatch(r"[a-f0-9]{64}", m["ipkHash"]["sha256"]) is not None,
                f"{app}: invalid SHA-256")
        source_url = checked_url(m["sourceUrl"], ref, basename + "_Fuentes.zip", BLOB)
        if config.get("fileNaming") == "appId":
            require(ipk_url == RAW + ref + "/" + basename + "_all.ipk"
                    and source_url == BLOB + ref + "/" + basename + "_Fuentes.zip",
                    f"{app}: noncanonical package URL")
        # Also validate the actual source link by fetching the corresponding raw ZIP.
        source = fetch(RAW + source_url[len(BLOB):], SOURCE_LIMIT)
        require(zipfile.is_zipfile(io.BytesIO(source)), f"{app}: invalid source ZIP")
        icon = fetch(icon_url, ICON_LIMIT)
        require(icon.startswith(b"\x89PNG\r\n\x1a\n"), f"{app}: invalid PNG icon")
        ipk = fetch(ipk_url, IPK_LIMIT)
        verify_ipk(ipk, m, icon, retired, legacy_tv=config.get("fileNaming") == "appId")
        results.append((app, version, len(ipk), hashlib.sha256(ipk).hexdigest()))
    return results


def main():
    catalog = strict_json(pathlib.Path("repo.json").read_bytes())
    policy = strict_json(POLICY.read_bytes())
    results = validate(catalog, policy)
    print(f"Active Homebrew catalog verified: {len(results)} approved independent applications; "
          "retired apps not listed.", flush=True)


if __name__ == "__main__":
    main()
