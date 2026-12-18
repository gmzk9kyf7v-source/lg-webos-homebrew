#!/usr/bin/env python3
"""Package KhronLive from a pinned, unmodified native engine and a reviewed webOS overlay."""
import argparse, copy, gzip, hashlib, io, json, pathlib, re, subprocess, tarfile
ROOT=pathlib.Path(__file__).resolve().parent
OLD='io.github.sarahahzub.chromium'
NEW='com.local.khronlive'
VERSION='0.1.0'
SHA='613dced7405d2719acff841bb31634a1786f222d021b51f77d2fb085089b66a7'
APP=f'usr/palm/applications/{NEW}/'
PKG=f'usr/palm/packages/{NEW}/'
def digest(b): return hashlib.sha256(b).hexdigest()
def jsonbytes(j): return (json.dumps(j,indent=2,ensure_ascii=False)+'\n').encode()
def ar_write(path, entries):
    with open(path,'wb') as f:
        f.write(b'!<arch>\n')
        for n,b in entries:
            f.write(f'{n:<16}{0:<12}{0:<6}{0:<6}{100644:<8}{len(b):<10}`\n'.encode())
            f.write(b)
            if len(b)%2:f.write(b'\n')
def pack_tar(src, transform, extras=()):
    output=io.BytesIO()
    with gzip.GzipFile(fileobj=output,mode='wb',mtime=0,compresslevel=6,filename='') as gz, tarfile.open(fileobj=gz,mode='w',format=tarfile.GNU_FORMAT) as dst, tarfile.open(fileobj=io.BytesIO(src),mode='r:gz') as inp:
        for member in inp:
            m=copy.copy(member)
            b=inp.extractfile(member).read() if member.isfile() else None
            m,b=transform(m,b)
            if b is not None:m.size=len(b)
            dst.addfile(m,io.BytesIO(b) if b is not None else None)
        for name,b in extras:
            m=tarfile.TarInfo(name);m.mode=0o644;m.size=len(b);m.mtime=0
            dst.addfile(m,io.BytesIO(b))
    return output.getvalue()
def main():
    p=argparse.ArgumentParser();p.add_argument('original',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args()
    assert digest(a.original.read_bytes())==SHA,'Upstream checksum mismatch'
    def read(name):return subprocess.check_output(['ar','p',str(a.original),name])
    overlay={str(f.relative_to(ROOT/'overlay')):f.read_bytes() for f in (ROOT/'overlay').rglob('*') if f.is_file()}
    expected={};replaced=set()
    def data(m,b):
        old=m.name;m.name=m.name.replace(OLD,NEW)
        if m.issym() or m.islnk():m.linkname=m.linkname.replace(OLD,NEW)
        if b is not None:
            if m.name==APP+'appinfo.json':
                j=json.loads(b);j.update(id=NEW,version=VERSION,title='KhronLive',vendor='KhronLive',iconColor='#D51E2B');b=jsonbytes(j)
            elif m.name==PKG+'packageinfo.json':
                j=json.loads(b);j.update(id=NEW,version=VERSION,app=NEW);b=jsonbytes(j)
            elif m.name.startswith(APP) and m.name[len(APP):] in overlay:
                key=m.name[len(APP):];b=overlay[key];replaced.add(key)
            else:expected[m.name]=(digest(b),m.mode)
        return m,b
    # extras determined using original archive member list (only under the existing extension).
    raw=read('data.tar.gz')
    with tarfile.open(fileobj=io.BytesIO(raw),mode='r:gz') as inp:
        names={m.name.replace(OLD,NEW) for m in inp}
    extras=[(APP+k,v) for k,v in sorted(overlay.items()) if APP+k not in names]
    assert all(n==APP+'ext/tvtools/diagnostics.js' for n,_ in extras),extras
    data_gz=pack_tar(raw,data,extras)
    assert replaced | {n[len(APP):] for n,_ in extras} == set(overlay)
    def control(m,b):
        if b is not None and m.name.lstrip('./')=='control':
            s=b.decode().replace(OLD,NEW).replace('Version: 1.1.26','Version: '+VERSION).replace('Maintainer: chromium-native','Maintainer: KhronLive').replace('Description: Chromium Browser (native webOS Chromium)','Description: KhronLive (native webOS Chromium; live TV profiles)')
            b=s.encode()
        return m,b
    ctl=pack_tar(read('control.tar.gz'),control)
    with tarfile.open(fileobj=io.BytesIO(data_gz),mode='r:gz') as f:
        members={m.name:m for m in f}
        assert not any(OLD in n for n in members)
        for n,(h,mode) in expected.items():
            assert members[n].mode==mode and digest(f.extractfile(n).read())==h,n
        for n in ('bin/run','browser/chrome'):
            m=members[APP+n];assert m.mode & 0o111 and f.extractfile(m).read(4)==b'\x7fELF'
        assert json.load(f.extractfile(APP+'appinfo.json'))['type']=='native'
        assert json.load(f.extractfile(APP+'appinfo.json'))['id']==NEW
        assert json.load(f.extractfile(PKG+'packageinfo.json'))['version']==VERSION
        assert any('license' in n.lower() for n in members)
    a.out.mkdir(parents=True,exist_ok=True)
    artifact=a.out/f'{NEW}_{VERSION}_arm.ipk'
    ar_write(artifact,[('debian-binary',read('debian-binary')),('control.tar.gz',ctl),('data.tar.gz',data_gz)])
    assert subprocess.check_output(['ar','t',str(artifact)]).decode().splitlines()==['debian-binary','control.tar.gz','data.tar.gz']
    info=dict(id=NEW,version=VERSION,architecture='arm',size=artifact.stat().st_size,sha256=digest(artifact.read_bytes()),upstreamVersion='1.1.26',upstreamSHA256=SHA,unchangedFiles=len(expected),nativeEngineUnchanged=True)
    (a.out/'build-info.json').write_bytes(jsonbytes(info));print(json.dumps(info,indent=2))
if __name__=='__main__':main()
