#!/usr/bin/env python3
"""Build a deterministic webOS-format-2 IPK, no runtime dependencies."""
import gzip, hashlib, io, json, pathlib, tarfile
BASE=pathlib.Path(__file__).resolve().parent
info=json.loads((BASE/'appinfo.json').read_text())
app,version=info['id'],info['version']
names=['appinfo.json','index.html','app.js','style.css','icon.png','largeIcon.png','webOSUserScripts/userScript.js']
prefix='usr/palm/applications/'+app
pkg='usr/palm/packages/'+app
def archive(files, dirs=()):
    out=io.BytesIO()
    with gzip.GzipFile(fileobj=out,mode='wb',mtime=0,filename='') as gz:
        with tarfile.open(fileobj=gz,mode='w',format=tarfile.GNU_FORMAT) as tar:
            for d in dirs:
                m=tarfile.TarInfo(d+'/');m.type=tarfile.DIRTYPE;m.mode=0o755;tar.addfile(m)
            for name,data in files.items():
                m=tarfile.TarInfo(name);m.size=len(data);m.mode=0o644;tar.addfile(m,io.BytesIO(data))
    return out.getvalue()
control=f'Package: {app}\nVersion: {version}\nSection: misc\nPriority: optional\nArchitecture: all\nwebOS-Package-Format-Version: 2\n'.encode()
files={prefix+'/'+name:(BASE/name).read_bytes() for name in names}
files[pkg+'/packageinfo.json']=json.dumps({'id':app,'version':version,'app':app,'services':[]},separators=(',',':')).encode()
members=[('debian-binary',b'2.0\n'),('control.tar.gz',archive({'control':control})),('data.tar.gz',archive(files,('usr','usr/palm','usr/palm/applications','usr/palm/packages',prefix,prefix+'/webOSUserScripts',pkg)))]
output=BASE.parent/f'{app}_{version}_all.ipk'
with output.open('wb') as f:
    f.write(b'!<arch>\n')
    for name,data in members:
        f.write(f'{name+"/":<16}{0:<12}{0:<6}{0:<6}{"100644":<8}{len(data):<10}`\n'.encode('ascii'))
        f.write(data)
        if len(data)%2:f.write(b'\n')
print(f'{output.name} {output.stat().st_size} bytes SHA256 {hashlib.sha256(output.read_bytes()).hexdigest()}')
