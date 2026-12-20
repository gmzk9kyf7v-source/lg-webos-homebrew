#!/usr/bin/env python3
"""Build a deterministic IPK in the same webOS package format as installed 0.4.0."""
from pathlib import Path
import gzip, io, json, tarfile, hashlib
BASE=Path(__file__).resolve().parent
info=json.loads((BASE/'appinfo.json').read_text())
app,version=info['id'],info['version']
prefix='usr/palm/applications/'+app
pkg='usr/palm/packages/'+app
def tar_gz(files, dirs=()):
    result=io.BytesIO()
    with gzip.GzipFile(fileobj=result,mode='wb',mtime=0) as zipped:
        with tarfile.open(fileobj=zipped,mode='w',format=tarfile.GNU_FORMAT) as tar:
            for d in dirs:
                entry=tarfile.TarInfo(d+'/');entry.type=tarfile.DIRTYPE;entry.mode=0o755;tar.addfile(entry)
            for name,data in files.items():
                entry=tarfile.TarInfo(name);entry.size=len(data);entry.mode=0o644;tar.addfile(entry,io.BytesIO(data))
    return result.getvalue()
control=f'Package: {app}\nVersion: {version}\nSection: misc\nPriority: optional\nArchitecture: all\nwebOS-Package-Format-Version: 2\n'.encode()
files={prefix+'/'+name:(BASE/name).read_bytes() for name in ('appinfo.json','index.html','app.js','icon.png','largeIcon.png')}
files[pkg+'/packageinfo.json']=json.dumps({'id':app,'version':version,'app':app,'services':[]},separators=(',',':')).encode()
members=[('debian-binary',b'2.0\n'),('control.tar.gz',tar_gz({'control':control})),('data.tar.gz',tar_gz(files,('usr','usr/palm','usr/palm/applications','usr/palm/packages',prefix,pkg)))]
output=BASE.parent/f'{app}_{version}_all.ipk'
with output.open('wb') as f:
    f.write(b'!<arch>\n')
    for name,data in members:
        f.write(f'{name+"/":<16}{0:<12}{0:<6}{0:<6}{"100644":<8}{len(data):<10}`\n'.encode('ascii'))
        f.write(data)
        if len(data)%2:f.write(b'\n')
print(f'{output.name} {output.stat().st_size} bytes SHA256 {hashlib.sha256(output.read_bytes()).hexdigest()}')
