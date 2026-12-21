#!/usr/bin/env python3
"""Compare the released LAB stage with this candidate and exercise the real swap."""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
old,new=map(lambda p:Path(p).resolve(),sys.argv[1:])
def overlay(root):return root/'overlay/ext/tvtools'
def files(root):return {p.relative_to(root).as_posix():p.read_bytes() for p in root.rglob('*') if p.is_file()}
a,b=files(overlay(old)),files(overlay(new))
assert a.keys()-b.keys()=={'worker-lab-0111.js'}
assert b.keys()-a.keys()=={'worker-lab-0112.js'}
assert {k for k in a.keys()&b.keys() if a[k]!=b[k]}=={'manifest.json','settings.js','ui.js','maintenance-lab.js'}
ma,mb=json.loads(a['manifest.json']),json.loads(b['manifest.json'])
assert ma['version']=='3.9.15' and mb['version']=='3.9.16'
assert {**ma,'version':'3.9.16','background':{'service_worker':'worker-lab-0112.js'}}==mb
# The prior release's run.sh (native flags, buffers, guards, codecs etc.) must be identical.
assert (old/'overlay/bin/run.sh').read_bytes()==(new/'overlay/bin/run.sh').read_bytes()
assert (old/'overlay/bin/lab-options.sh').read_text().replace('worker-lab-0111.js','worker-lab-0112.js')==(new/'overlay/bin/lab-options.sh').read_text()
assert (old/'launcher/icon.png').read_bytes()==(new/'launcher/icon.png').read_bytes()
run=(new/'overlay/bin/run.sh').read_text()
swap=run[run.index('# KhronLive 0.3.0:'):run.index('\n\t# Free memory for TV Tools')]
with tempfile.TemporaryDirectory() as tmp:
    t=Path(tmp);profile=t/'flash/profile';profile.mkdir(parents=True)
    flash=t/'flash';ram=t/'ram';ram.mkdir()
    ext=flash/'ext';ext.mkdir();shutil.copytree(overlay(old),ext/'tvtools')
    (ext/'.version').write_text('0.1.11 simulated-preserved-marker')
    # Representative persistence paths; test verifies exact bytes, not a live Chrome profile.
    for name in ('Default/Bookmarks','Default/Preferences','Default/Service Worker/Database/000001.log',
                 'Default/Local Extension Settings/abcdefghijklmnop/000001.log'):
        p=profile/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(f'saved {name}'.encode())
    (ext/'blocker').mkdir();(ext/'blocker/manifest.json').write_text('original blocker')
    before=files(profile);blocker=files(ext/'blocker')
    package=t/'package';shutil.copytree(new/'overlay',package)
    (package/'appinfo.json').write_text(json.dumps({'id':'com.local.khronlive.lab','version':'0.1.12'},indent=2))
    env={**os.environ,'S':str(flash),'T':str(ram),'D':str(package)}
    cmd='. "$D/bin/lab-options.sh"\n'+swap+'\n echo "$KL_EXT_REFRESH"'
    def boot():return subprocess.run(['sh','-c',cmd],env=env,check=True,capture_output=True,text=True,timeout=20).stdout.strip()
    assert boot()=='1' and boot()=='0'
    assert files(ext/'tvtools')==b and files(profile)==before and files(ext/'blocker')==blocker
    assert (ext/'.version').read_text().startswith('0.1.12 ')
    assert not (ext/'.tvtools-old').exists() and not (ext/'.tvtools-new').exists()
print("PASS LAB 0.1.11 -> 0.1.12 actual overlay swap; unchanged media scripts/native startup/manifest permissions/branding, simulated profile and blocker byte-identical")
