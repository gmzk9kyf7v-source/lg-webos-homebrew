"""Simulate the exact bundled extension update on a populated profile."""
from pathlib import Path
import tempfile, subprocess, shutil, json, hashlib, base64, os
root=Path(__file__).resolve().parents[1]
script=(root/'overlay/bin/run.sh').read_text()
assert '--user-data-dir="$S/profile"' in script and '--disk-cache-size=33554432' in script
assert 'rm -rf "$S/profile/Default/Service Worker"' not in script
assert 'rm -rf "$S/ext"' not in script and 'rm -rf "$S/ubol"' not in script
manifest=json.loads((root/'overlay/ext/tvtools/manifest.json').read_text())
digest=hashlib.sha256(base64.b64decode(manifest['key'])).hexdigest()[:32]
assert ''.join(chr(ord('a')+int(c,16)) for c in digest)=='ikkplgnegbekkbamfelhaeahnaddgnma'
assert manifest['background']['service_worker']=='worker-154.js'
previous=os.environ.get('KL_PREVIOUS_ROOT')
if previous:
    previous=Path(previous)
    oldmanifest=json.loads((previous/'overlay/ext/tvtools/manifest.json').read_text())
    assert oldmanifest['version']=='3.9.3' and oldmanifest['key']==manifest['key']
    assert oldmanifest['permissions']==manifest['permissions'] and oldmanifest['host_permissions']==manifest['host_permissions']
    assert (previous/'overlay/bin/run.sh').read_bytes()==(root/'overlay/bin/run.sh').read_bytes()
    assert (root/'overlay/ext/tvtools/worker-153.js').read_bytes()==(previous/'overlay/ext/tvtools/worker-153.js').read_bytes()
part=script[script.index('\tEXT=$S/ext/tvtools'):script.index('\t# Free memory for TV Tools')]
with tempfile.TemporaryDirectory(dir=root) as tmp:
    t=Path(tmp);s=t/'stored';d=t/'package'
    for f in ('profile/Default/Extensions/my-blocker/1.0/manifest.json','profile/Default/Local Extension Settings/my-blocker/00001.ldb','profile/Default/Service Worker/Database/LOG','profile/Default/Bookmarks','profile/Default/Preferences','profile/Default/Local Extension Settings/ikkplgnegbekkbamfelhaeahnaddgnma/00001.ldb','ext/other-extension/keep','ubol/keep'):
        p=s/f;p.parent.mkdir(parents=True,exist_ok=True);p.write_text('preserve:'+f)
    files={p:p.read_bytes() for p in s.rglob('*') if p.is_file()}
    old=s/'ext/tvtools'
    if previous: shutil.copytree(previous/'overlay/ext/tvtools',old)
    else: old.mkdir();(old/'manifest.json').write_text('{"version":"3.9.3"}')
    (old/'monitor.js').write_text('legacy monitor')
    (s/'ext/.version').write_text('1.5.3 old')
    shutil.copytree(root/'overlay/ext/tvtools',d/'ext/tvtools')
    (d/'appinfo.json').write_text('{"version": "1.5.4"}')
    for _ in range(2):
        subprocess.run(['sh','-c',part],env={'S':str(s),'D':str(d),'PATH':'/usr/bin:/bin'},check=True)
        assert all(p.read_bytes()==b for p,b in files.items())
        assert (old/'worker-154.js').is_file()
        assert not (old/'monitor.js').exists()
        assert json.loads((old/'manifest.json').read_text())['version']=='3.9.4'
        assert (s/'ext/.version').read_text().startswith('1.5.4 ')
# Fault injection: a failed copy/swap retains populated profile and prior extension;
# an interrupted swap restores/retries the new bundle on restart.
for mode in ('cp-failure','swap-failure','interrupted-swap'):
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        t=Path(tmp);s=t/'stored';d=t/'package';bin=t/'bin';bin.mkdir()
        old=s/'ext/tvtools';old.mkdir(parents=True)
        (old/'manifest.json').write_text('{"version":"3.9.3"}')
        (s/'ext/.version').write_text('1.5.3 old')
        (s/'profile/Default').mkdir(parents=True);(s/'profile/Default/Bookmarks').write_text('PRESERVE')
        (s/'ext/other').mkdir();(s/'ext/other/sentinel').write_text('KEEP')
        shutil.copytree(root/'overlay/ext/tvtools',d/'ext/tvtools')
        (d/'appinfo.json').write_text('{"version":"1.5.4"}')
        if mode=='cp-failure':
            (bin/'cp').write_text('#!/bin/sh\ncase "$*" in *".tvtools-new"*) exit 1;; esac\nexec /bin/cp "$@"\n');(bin/'cp').chmod(0o755)
        elif mode=='swap-failure':
            (bin/'mv').write_text('#!/bin/sh\ncase "$1" in *".tvtools-new") exit 1;; esac\nexec /bin/mv "$@"\n');(bin/'mv').chmod(0o755)
        else:
            old.rename(s/'ext/.tvtools-old');(s/'ext/.tvtools-new').mkdir()
        subprocess.run(['sh','-c',part],env={'S':str(s),'D':str(d),'PATH':str(bin)+':/usr/bin:/bin'},check=True)
        assert (s/'profile/Default/Bookmarks').read_text()=='PRESERVE'
        assert (s/'ext/other/sentinel').read_text()=='KEEP'
        assert json.loads((old/'manifest.json').read_text())['version']==('3.9.4' if mode=='interrupted-swap' else '3.9.3')
        print('PASS upgrade fault:',mode)
# Test the actual small-log copy function from run.sh: unchanged files keep their timestamps.
copy_function=script[script.index('copy_small_if_changed() {'):script.index('\n\t\t  save() {')]
with tempfile.TemporaryDirectory(dir=root) as tmp:
    t=Path(tmp);src=t/'ram';dst=t/'flash';src.mkdir();dst.mkdir()
    (src/'guard.log').write_text('first')
    env={'T':str(src),'CL':str(dst),'PATH':'/usr/bin:/bin'}
    run=lambda:subprocess.run(['sh','-c',copy_function+'\ncopy_small_if_changed guard.log; copy_small_if_changed absent.log'],env=env,check=True)
    run()
    import os
    os.utime(dst/'guard.log',ns=(1_000_000_000,1_000_000_000))
    run();assert (dst/'guard.log').stat().st_mtime_ns==1_000_000_000
    (src/'guard.log').write_text('second');run();assert (dst/'guard.log').read_text()=='second'
print('PASS: upgrade preserves blocker, settings, bookmarks, service workers, extension ID and profile')
