#!/usr/bin/env python3
"""Compare the released LAB stage with this candidate and exercise the real swap."""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
old,new=map(lambda p:Path(p).resolve(),sys.argv[1:])
def overlay(root):return root/'overlay/ext/tvtools'
def files(root):return {p.relative_to(root).as_posix():p.read_bytes() for p in root.rglob('*') if p.is_file()}
a,b=files(overlay(old)),files(overlay(new))
ma,mb=json.loads(a['manifest.json']),json.loads(b['manifest.json'])
previous_version='0.1.15'
previous_worker='worker-lab-0115.js'
assert ma['version']=='3.9.19' and ma['background']['service_worker']==previous_worker
assert a.keys()-b.keys()=={previous_worker}
assert b.keys()-a.keys()=={'worker-lab-0116.js'}
expected={'manifest.json','vod-retry.js','diagnostics.js','bridge.js','page.js','lab-home.js'}
changed={k for k in a.keys()&b.keys() if a[k]!=b[k]}
assert changed==expected,changed^expected
assert {**ma,'version':'3.9.20','background':{'service_worker':'worker-lab-0116.js'}}==mb
# Check entire startup script including native flags, guards, audio, GPU and memory defaults.
expected_run=(old/'overlay/bin/run.sh').read_text()
assert (new/'overlay/bin/run.sh').read_text()==expected_run
old_opts=(old/'overlay/bin/lab-options.sh').read_text().replace(previous_worker,'worker-lab-0116.js')
new_opts=(new/'overlay/bin/lab-options.sh').read_text()
assert new_opts.split('lab_start_page()')[0]==old_opts.split('lab_start_page()')[0]
assert new_opts.split('lab_require_extension()')[1]==old_opts.split('lab_require_extension()')[1]
assert (old/'launcher/icon.png').read_bytes()==(new/'launcher/icon.png').read_bytes()
run=(new/'overlay/bin/run.sh').read_text()
swap=run[run.index('# KhronLive 0.3.0:'):run.index('\n\t# Free memory for TV Tools')]
with tempfile.TemporaryDirectory() as tmp:
    t=Path(tmp);profile=t/'flash/profile';profile.mkdir(parents=True)
    flash=t/'flash';ram=t/'ram';ram.mkdir()
    ext=flash/'ext';ext.mkdir();shutil.copytree(overlay(old),ext/'tvtools')
    (ext/'.version').write_text(previous_version+' simulated-preserved-marker')
    # Representative persistence paths; test verifies exact bytes, not a live Chrome profile.
    for name in ('Default/Bookmarks','Default/Preferences','Default/Service Worker/Database/000001.log',
                 'Default/Local Extension Settings/abcdefghijklmnop/000001.log'):
        p=profile/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(f'saved {name}'.encode())
    (ext/'blocker').mkdir();(ext/'blocker/manifest.json').write_text('original blocker')
    before=files(profile);blocker=files(ext/'blocker')
    package=t/'package';shutil.copytree(new/'overlay',package)
    (package/'appinfo.json').write_text(json.dumps({'id':'com.local.khronlive.lab','version':'0.1.16'},indent=2))
    env={**os.environ,'S':str(flash),'T':str(ram),'D':str(package)}
    cmd='. "$D/bin/lab-options.sh"\nlab_load_options\n'+swap+'\n echo "$KL_EXT_REFRESH"'
    def boot():return subprocess.run(['sh','-c',cmd],env=env,check=True,capture_output=True,text=True,timeout=20).stdout.strip()
    assert boot()=='1' and boot()=='0'
    assert files(ext/'tvtools')==b and files(profile)==before and files(ext/'blocker')==blocker
    assert (ext/'.version').read_text().startswith('0.1.16 ')
    assert not (ext/'.tvtools-old').exists() and not (ext/'.tvtools-new').exists()
    # Switch on the same installed version and back, including failed staging.
    options=ram/'media.opts';manifest=ext/'tvtools/manifest.json'
    variant=package/'bin/lab-newtab.json'
    chosen=variant.read_bytes()
    options.write_text('newtab=home\n')
    variant.rename(package/'bin/hidden')
    failure=subprocess.run(['sh','-c',cmd],env=env,capture_output=True,timeout=20)
    assert failure.returncode==78 and files(ext/'tvtools')==b
    (package/'bin/hidden').rename(variant)
    assert boot()=='1' and boot()=='0'
    assert files(ext/'tvtools')=={**b,'manifest.json':chosen}
    manifest.write_text('{}')
    assert boot()=='1' and manifest.read_bytes()==chosen
    for option in ('newtab=classic\nnewtab=home\n','newtab=lite\n','newtab=home\n'+'x'*260,'# newtab=home\n',''):
        options.write_text(option)
        boot()
        assert files(ext/'tvtools')==b and boot()=='0'
    assert files(profile)==before and files(ext/'blocker')==blocker
    assert not (ext/'.tvtools-old').exists() and not (ext/'.tvtools-new').exists()
print(f"PASS LAB {previous_version} -> 0.1.16: real overlay swap, same playback flags and default permissions, simulated profile and blocker, opt-in and rollback")
