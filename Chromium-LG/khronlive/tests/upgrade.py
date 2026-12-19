"""Simulate the exact bundled extension update on a populated profile."""
from pathlib import Path
import tempfile, subprocess, shutil, json, hashlib, base64
root=Path(__file__).resolve().parents[1]
script=(root/'overlay/bin/run.sh').read_text()
assert '--user-data-dir="$S/profile"' in script and '--disk-cache-size=33554432' in script
assert 'rm -rf "$S/profile/Default/Service Worker"' not in script
assert 'rm -rf "$S/ext"' not in script and 'rm -rf "$S/ubol"' not in script
manifest=json.loads((root/'overlay/ext/tvtools/manifest.json').read_text())
digest=hashlib.sha256(base64.b64decode(manifest['key'])).hexdigest()[:32]
assert ''.join(chr(ord('a')+int(c,16)) for c in digest)=='ikkplgnegbekkbamfelhaeahnaddgnma'
assert manifest['background']['service_worker']=='worker-030.js'
part=script[script.index('\tEXT=$S/ext/tvtools'):script.index('\t# Free memory for TV Tools')]
with tempfile.TemporaryDirectory(dir=root) as tmp:
    t=Path(tmp);s=t/'stored';d=t/'package'
    for f in ('profile/Default/Extensions/my-blocker/1.0/manifest.json','profile/Default/Local Extension Settings/my-blocker/00001.ldb','profile/Default/Service Worker/Database/LOG','profile/Default/Bookmarks','profile/Default/Preferences','ext/other-extension/keep','ubol/keep'):
        p=s/f;p.parent.mkdir(parents=True,exist_ok=True);p.write_text('preserve:'+f)
    files={p:p.read_bytes() for p in s.rglob('*') if p.is_file()}
    old=s/'ext/tvtools';old.mkdir();(old/'manifest.json').write_text('{"version":"2.6.4"}')
    (s/'ext/.version').write_text('0.2.1 old')
    shutil.copytree(root/'overlay/ext/tvtools',d/'ext/tvtools')
    (d/'appinfo.json').write_text('{"version": "0.3.0"}')
    for _ in range(2):
        subprocess.run(['sh','-c',part],env={'S':str(s),'D':str(d),'PATH':'/usr/bin:/bin'},check=True)
        assert all(p.read_bytes()==b for p,b in files.items())
        assert (old/'worker-030.js').is_file()
        assert json.loads((old/'manifest.json').read_text())['version']=='2.7.0'
        assert (s/'ext/.version').read_text().startswith('0.3.0 ')
print('PASS: upgrade preserves blocker, settings, bookmarks, service workers, extension ID and profile')
