#!/usr/bin/env python3
"""Check reproducibility, ar/tar layout, app metadata and exact source payload."""
import hashlib,io,json,pathlib,subprocess,tarfile
BASE=pathlib.Path(__file__).resolve().parent
info=json.loads((BASE/'appinfo.json').read_text())
app,ver=info['id'],info['version'];p=BASE.parent/f'{app}_{ver}_all.ipk'
old=p.read_bytes()
subprocess.run(['python3',str(BASE/'build.py')],check=True)
assert old==p.read_bytes(), 'Package is not reproducible'
assert len(old)<50_000
assert subprocess.check_output(['ar','t',str(p)]).decode().splitlines()==['debian-binary','control.tar.gz','data.tar.gz']
assert subprocess.check_output(['ar','p',str(p),'debian-binary'])==b'2.0\n'
def readtar(name): return tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['ar','p',str(p),name])),mode='r:gz')
with readtar('control.tar.gz') as t:
    assert t.getnames()==['control']
    c=t.extractfile('control').read().decode()
    for line in ['Package: '+app,'Version: '+ver,'Architecture: all','webOS-Package-Format-Version: 2']:assert line in c
prefix='usr/palm/applications/'+app+'/'
pkg='usr/palm/packages/'+app+'/packageinfo.json'
names=['appinfo.json','index.html','app.js','style.css','icon.png','largeIcon.png','webOSUserScripts/userScript.js']
with readtar('data.tar.gz') as t:
    assert {m.name for m in t if m.isfile()}=={prefix+n for n in names}|{pkg}
    assert all(m.mode==(0o755 if m.isdir() else 0o644) and (m.isdir() or m.isfile()) and '..' not in pathlib.PurePosixPath(m.name).parts for m in t.getmembers())
    for n in names:assert t.extractfile(prefix+n).read()==(BASE/n).read_bytes()
    package=json.load(t.extractfile(pkg))
    assert package=={'id':app,'version':ver,'app':app,'services':[]}
assert info['requiredACG']==[] and info['type']=='web'
assert not any(k in info for k in ('privilegedJail','allowCrossDomain','services'))
print('PASS reproducible IPK, exact payload, metadata, size, permissions and safe tar paths')
print('SHA256',hashlib.sha256(old).hexdigest())
