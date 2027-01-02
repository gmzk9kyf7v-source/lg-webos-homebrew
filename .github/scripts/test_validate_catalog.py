"""Regression cases for catalog validation; synthetic packages only, no network."""
import copy
import hashlib
import importlib.util
import io
import json
import pathlib
import subprocess
import tarfile
import tempfile
import unittest
import urllib.error
import zipfile
from urllib.parse import quote

spec = importlib.util.spec_from_file_location(
    "validator", pathlib.Path(__file__).with_name("validate-catalog.py"))
v = importlib.util.module_from_spec(spec)
spec.loader.exec_module(v)

PNG = b"\x89PNG\r\n\x1a\n" + b"synthetic-icon"


def dumps(data):
    return json.dumps(data).encode()


def archive(files, extra=None, *, dialect=tarfile.USTAR_FORMAT, timestamp=1700000000):
    stream = io.BytesIO()
    with tarfile.open(fileobj=stream, mode="w:gz", format=dialect) as tar:
        for path, data in files.items():
            entry = tarfile.TarInfo(path)
            entry.size = len(data)
            entry.mtime = timestamp
            tar.addfile(entry, io.BytesIO(data))
        if extra is not None:
            extra.mtime = timestamp
            tar.addfile(extra)
    return stream.getvalue()


def build_ipk(app, version, title, *, mutate=None, extra=None, control_app=None,
              control_version=None, bad_ar=False, ar_timestamp=1700000000, dialect=tarfile.USTAR_FORMAT, tar_timestamp=1700000000):
    a = "usr/palm/applications/" + app + "/"
    p = "usr/palm/packages/" + app + "/"
    service = app + ".bridge"
    s = "usr/palm/services/" + service + "/"
    files = {
        a + "appinfo.json": dumps({"id": app, "version": version, "type": "web",
                                   "title": title, "icon": "icon.png", "main": "index.html"}),
        a + "icon.png": PNG,
        a + "index.html": b"<html></html>",
        p + "packageinfo.json": dumps({"id": app, "app": app, "version": version, "services": [service]}),
        s + "package.json": dumps({"name": service, "version": version, "main": "service.js"}),
        s + "services.json": dumps({"id": service, "services": [{"name": service, "commands": [
            {"name": "prepare", "public": False}, {"name": "stop", "public": False}]}]}),
        s + "service.js": b"// synthetic fixture",
    }
    if mutate:
        mutate(files, a, p, s)
    control = ("Package: " + (control_app or app) + "\nVersion: " + (control_version or version)
               + "\nArchitecture: all\nwebOS-Package-Format-Version: 2\n").encode()
    blobs = {"debian-binary": b"2.0\n",
             "control.tar.gz": archive({"control": control}, dialect=dialect, timestamp=tar_timestamp)}
    if not bad_ar:
        blobs["data.tar.gz"] = archive(files, extra, dialect=dialect, timestamp=tar_timestamp)
    out = bytearray(b"!<arch>\n")
    for name, blob in blobs.items():
        header = (name.ljust(16) + str(ar_timestamp).ljust(12) + "0".ljust(6)
                  + "0".ljust(6) + "100644".ljust(8) + str(len(blob)).ljust(10) + "`\n")
        out.extend(header.encode("ascii")); out.extend(blob)
        if len(blob) % 2:
            out.extend(b"\n")
    return bytes(out)


class CatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.policy = v.strict_json(v.POLICY.read_bytes())
        cls.ids = list(cls.policy["active"])
        cls.files = {}
        cls.catalog = {"paging": {"page": 1, "maxPage": 1, "count": len(cls.ids),
                                   "itemsTotal": len(cls.ids)}, "packages": []}
        cls.manifests = {}
        cls.ipks = {}
        source = io.BytesIO()
        with zipfile.ZipFile(source, "w") as z:
            z.writestr("source.txt", "synthetic source")
        # Use a future version, proving the validator does not pin 0.0.32.
        version = "9.8.7"
        for app, config in cls.policy["active"].items():
            ref = config["ref"]
            base = v.RAW + ref + "/"
            title = "Epic+LG " + version + config["titleSuffix"]
            basename = v.package_basename(app, version, config)
            file_url = base + quote(basename) + "_all.ipk"
            icon_url = base + v.FOLDER + "/" + version + config["iconSuffix"] + "/app/icon.png"
            source_path = quote(basename) + "_Fuentes.zip"
            manifest_url = base + app + "_" + version + ".manifest.json"
            ipk = build_ipk(app, version, title)
            cls.ipks[app] = ipk
            m = {"id": app, "version": version, "title": title, "type": "web", "rootRequired": False,
                 "iconUri": icon_url, "ipkUrl": file_url, "sourceUrl": v.BLOB + ref + "/" + source_path,
                 "ipkSize": len(ipk), "ipkHash": {"sha256": hashlib.sha256(ipk).hexdigest()}}
            cls.manifests[app] = m
            cls.files.update({manifest_url: dumps(m), icon_url: PNG, file_url: ipk,
                              base + source_path: source.getvalue()})
            cls.catalog["packages"].append({"id": app, "title": title, "iconUri": icon_url,
                                            "manifestUrl": manifest_url})

    def setUp(self):
        self.cat = copy.deepcopy(self.catalog)
        self.pol = copy.deepcopy(self.policy)
        self.data = self.files.copy()
        self.app = self.ids[-1]
        self.entry = self.cat["packages"][-1]
        self.m = copy.deepcopy(self.manifests[self.app])

    def fetch(self, url, limit):
        if url not in self.data:
            raise FileNotFoundError(url)
        result = self.data[url]
        v.require(len(result) <= limit, "fixture size limit")
        return result

    def valid(self):
        return v.validate(self.cat, self.pol, self.fetch)

    def sync_manifest(self):
        self.data[self.entry["manifestUrl"]] = dumps(self.m)

    def ipk(self, **kwargs):
        p = build_ipk(self.app, self.m["version"], self.m["title"], **kwargs)
        self.data[self.m["ipkUrl"]] = p
        self.m["ipkSize"] = len(p)
        self.m["ipkHash"]["sha256"] = hashlib.sha256(p).hexdigest()
        self.sync_manifest()

    def reject(self, regex):
        with self.assertRaisesRegex(ValueError, regex):
            self.valid()

    def test_valid_independent_packages_and_future_version(self):
        self.assertEqual(len(self.valid()), len(self.ids))

    def test_literal_plus_urls(self):
        # Exercise legacy naming even when all live packages use canonical names.
        self.pol["active"][self.app]["fileNaming"] = "display"
        ref = self.pol["active"][self.app]["ref"]
        stem = "Epic+LG_" + self.m["version"] + self.pol["active"][self.app]["fileSuffix"]
        for key in ["ipkUrl", "sourceUrl"]:
            old = self.m[key]
            new = (v.RAW if key == "ipkUrl" else v.BLOB) + ref + "/" + stem + (
                "_all.ipk" if key == "ipkUrl" else "_Fuentes.zip")
            source_old = old if key == "ipkUrl" else v.RAW + old[len(v.BLOB):]
            source_new = new if key == "ipkUrl" else v.RAW + new[len(v.BLOB):]
            self.data[source_new] = self.data.pop(source_old)
            self.m[key] = new
        self.sync_manifest()
        self.assertEqual(len(self.valid()), len(self.ids))

    def test_invalid_file_naming_policy(self):
        self.pol["active"][self.app]["fileNaming"] = "unsafe"
        self.reject("invalid fileNaming policy")

    def test_noncanonical_ipk_url(self):
        self.pol["active"][self.app]["fileNaming"] = "appId"
        ref = self.pol["active"][self.app]["ref"]
        self.m["ipkUrl"] = v.RAW + ref + "/%63" + self.app[1:] + "_" + self.m["version"] + "_all.ipk"
        self.m["sourceUrl"] = v.BLOB + ref + "/" + self.app + "_" + self.m["version"] + "_Fuentes.zip"
        self.sync_manifest()
        self.reject("noncanonical package URL")

    def test_wrong_count(self):
        self.cat["paging"]["count"] += 1
        self.reject("count/itemsTotal")

    def test_boolean_count(self):
        self.cat["paging"]["page"] = True
        self.reject("count/itemsTotal")

    def test_duplicate_id(self):
        self.entry["id"] = self.ids[0]
        self.reject("duplicate IDs")

    def test_retired_app(self):
        self.entry["id"] = self.policy["retired"][0]
        self.reject("Retired apps")

    def test_unapproved_or_replaced_app(self):
        self.entry["id"] = "com.local.unknown"
        self.reject("Active-app policy mismatch")

    def test_missing_active_app(self):
        self.cat["packages"].pop()
        self.cat["paging"]["count"] -= 1
        self.cat["paging"]["itemsTotal"] -= 1
        self.reject("Active-app policy mismatch")

    def test_wrong_ref(self):
        self.entry["manifestUrl"] = self.entry["manifestUrl"].replace(
            self.pol["active"][self.app]["ref"] + "/", "main/")
        self.reject("publication ref")

    def test_external_host(self):
        self.entry["manifestUrl"] = self.entry["manifestUrl"].replace(
            "raw.githubusercontent.com", "example.com")
        self.reject("invalid manifest URL")

    def test_url_query(self):
        self.entry["manifestUrl"] += "?x=1"
        self.reject("query")

    def test_traversal(self):
        head, name = self.m["ipkUrl"].rsplit("/", 1)
        self.m["ipkUrl"] = head + "/%2e%2e/" + name
        self.sync_manifest()
        self.reject("Invalid repository or archive path")

    def test_wrong_manifest_id(self):
        self.m["id"] = self.ids[0]
        self.sync_manifest()
        self.reject("manifest ID/title/version")

    def test_wrong_version(self):
        self.m["version"] = "9.9.9"
        self.sync_manifest()
        self.reject("manifest ID/title/version")

    def test_wrong_title(self):
        self.m["title"] += " bad"
        self.sync_manifest()
        self.reject("manifest ID/title/version")

    def test_root_required(self):
        self.m["rootRequired"] = True
        self.sync_manifest()
        self.reject("root requirement")

    def test_wrong_icon_url(self):
        self.m["iconUri"] = self.m["iconUri"].replace("icon.png", "another.png")
        self.sync_manifest()
        self.reject("manifest icon mismatch")

    def test_wrong_icon_bytes(self):
        self.data[self.m["iconUri"]] += b"modified"
        self.reject("packaged icon mismatch")

    def test_wrong_size(self):
        self.m["ipkSize"] += 1
        self.sync_manifest()
        self.reject("IPK size or SHA-256 mismatch")

    def test_bad_hash(self):
        self.m["ipkHash"]["sha256"] = "0" * 64
        self.sync_manifest()
        self.reject("IPK size or SHA-256 mismatch")

    def test_corrupted_download(self):
        bad = bytearray(self.data[self.m["ipkUrl"]])
        bad[-1] ^= 1
        self.data[self.m["ipkUrl"]] = bytes(bad)
        self.reject("IPK size or SHA-256 mismatch")

    def test_missing_download(self):
        del self.data[self.m["ipkUrl"]]
        with self.assertRaises(FileNotFoundError):
            self.valid()

    def test_bad_source_zip(self):
        url = v.RAW + self.m["sourceUrl"][len(v.BLOB):]
        self.data[url] = b"not zip"
        self.reject("invalid source ZIP")

    def test_wrong_ipk_path(self):
        self.m["ipkUrl"] = self.m["ipkUrl"].replace("_all.ipk", "_other.ipk")
        self.sync_manifest()
        self.reject("Wrong publication ref or path")

    def test_bad_ar(self):
        self.ipk(bad_ar=True)
        self.reject("invalid IPK archive|Invalid AR member header")

    def replace_ipk_bytes(self, data):
        self.data[self.m["ipkUrl"]] = data
        self.m["ipkSize"] = len(data)
        self.m["ipkHash"]["sha256"] = hashlib.sha256(data).hexdigest()
        self.sync_manifest()

    def test_ar_name_suffix_rejected(self):
        data = bytearray(self.ipks[self.app])
        data[8:24] = b"debian-binary/  "
        self.replace_ipk_bytes(bytes(data))
        self.reject("Non-SDK AR member name")

    def test_ar_mode_rejected(self):
        data = bytearray(self.ipks[self.app])
        data[48:56] = b"644     "
        self.replace_ipk_bytes(bytes(data))
        self.reject("Incompatible AR timestamp or mode")

    def test_epoch_zero_ar_rejected(self):
        self.ipk(ar_timestamp=0)
        self.reject("Incompatible AR timestamp")

    def test_epoch_zero_tar_rejected(self):
        self.ipk(tar_timestamp=0)
        self.reject("Incompatible TAR member timestamp")

    def test_gnu_tar_rejected(self):
        self.ipk(dialect=tarfile.GNU_FORMAT)
        self.reject("Incompatible TAR dialect")

    def test_wrong_control_id(self):
        self.ipk(control_app=self.ids[0])
        self.reject("control metadata mismatch")

    def test_wrong_control_version(self):
        self.ipk(control_version="1.2.3")
        self.reject("control metadata mismatch")

    def test_wrong_packaged_id(self):
        def mutate(files, a, p, s):
            m = json.loads(files[a + "appinfo.json"])
            m["id"] = self.ids[0]
            files[a + "appinfo.json"] = dumps(m)
        self.ipk(mutate=mutate)
        self.reject("packaged metadata mismatch")

    def test_wrong_service_id(self):
        def mutate(files, a, p, s):
            m = json.loads(files[s + "package.json"])
            m["name"] = self.ids[0] + ".bridge"
            files[s + "package.json"] = dumps(m)
        self.ipk(mutate=mutate)
        self.reject("service metadata mismatch")

    def test_public_service_command(self):
        def mutate(files, a, p, s):
            m = json.loads(files[s + "services.json"])
            m["services"][0]["commands"][0]["public"] = True
            files[s + "services.json"] = dumps(m)
        self.ipk(mutate=mutate)
        self.reject("must remain private")

    def test_missing_app_main(self):
        self.ipk(mutate=lambda f, a, p, s: f.pop(a + "index.html"))
        self.reject("missing application entry point")

    def test_other_packaged_app(self):
        self.ipk(mutate=lambda f, a, p, s: f.update(
            {"usr/palm/applications/" + self.ids[0] + "/index.html": b"x"}))
        self.reject("unexpected application")

    def test_archive_symlink(self):
        entry = tarfile.TarInfo("usr/palm/applications/" + self.app + "/link")
        entry.type = tarfile.SYMTYPE
        entry.linkname = "/etc/passwd"
        self.ipk(extra=entry)
        self.reject("unsafe archive entry")

    def test_archive_traversal(self):
        entry = tarfile.TarInfo("../outside")
        self.ipk(extra=entry)
        self.reject("Invalid repository or archive path")

    def test_duplicate_json_key(self):
        with self.assertRaisesRegex(ValueError, "Duplicate JSON key"):
            v.strict_json(b'{"version":"1","version":"2"}')


class DownloaderTests(unittest.TestCase):
    url = v.RAW + "test/file"

    class Response(io.BytesIO):
        status = 200
        def __init__(self, data, url, length=None):
            super().__init__(data)
            self.url = url
            self.headers = {} if length is None else {"Content-Length": str(length)}
        def geturl(self):
            return self.url

    class Opener:
        def __init__(self, outcomes):
            self.outcomes = iter(outcomes)
            self.calls = 0
        def open(self, request, timeout):
            self.calls += 1
            obj = next(self.outcomes)
            if isinstance(obj, Exception):
                raise obj
            return obj

    def test_success_and_retry(self):
        err = urllib.error.HTTPError(self.url, 503, "temporary", {}, None)
        opener = self.Opener([err, self.Response(b"OK", self.url, 2)])
        self.assertEqual(v.download(self.url, 2, opener=opener, sleep=lambda _: None), b"OK")
        self.assertEqual(opener.calls, 2)

    def test_missing_file_fails_after_bounded_retries(self):
        err = urllib.error.HTTPError(self.url, 404, "not found", {}, None)
        opener = self.Opener([err, err, err])
        with self.assertRaises(urllib.error.HTTPError):
            v.download(self.url, 2, opener=opener, sleep=lambda _: None)
        self.assertEqual(opener.calls, 3)

    def test_unapproved_redirect(self):
        opener = self.Opener([self.Response(b"OK", "https://example.com", 2)])
        with self.assertRaisesRegex(ValueError, "Unexpected response"):
            v.download(self.url, 2, opener=opener)

    def test_oversized_download_no_length(self):
        opener = self.Opener([self.Response(b"123", self.url)])
        with self.assertRaisesRegex(ValueError, "allowed size"):
            v.download(self.url, 2, opener=opener)

    def test_truncated_download(self):
        opener = self.Opener([self.Response(b"1", self.url, 2)])
        with self.assertRaisesRegex(ValueError, "Incomplete download"):
            v.download(self.url, 2, opener=opener)


if __name__ == "__main__":
    unittest.main()
