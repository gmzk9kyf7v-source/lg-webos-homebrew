#!/usr/bin/env python3
"""Independent release asset and launcher integrity gate; never changes catalog."""
import hashlib,json,pathlib,re,subprocess,sys,tarfile,tempfile
root=pathlib.Path(sys.argv[1]);stage=pathlib.Path(sys.argv[2]);v='0.1.16'
expected={'com.local.khronlive.lab_0.1.16_arm.ipk':('com.local.khronlive.lab','native','Epic Live LAB','arm'),'com.local.epicplus.tv.lab_0.1.16_all.ipk':('com.local.epicplus.tv.lab','web','Epic+ TV LAB','all')}
rows=(root/'SHA256SUMS').read_text().splitlines();hashes={}
for row in rows:
    m=re.fullmatch(r'([a-f0-9]{64})  ([^/]+)',row);assert m and m[2] not in hashes;hashes[m[2]]=m[1]
assert hashes.keys()==expected.keys()
info=json.loads((root/'build-info.json').read_text());native=json.loads((root/'native-verified.json').read_text());assert info['version']==v and info['id']=='com.local.khronlive.lab' and info['upstreamVersion']=='1.1.39' and info['nativeEngineUnchanged'] is True
assert info['upstreamSHA256']==native['upstreamSHA256']=='8f88f62812f9b6793bdc79c212d65fbb89d7c3cfe21489b1f222287c36510e87' and native['port']=='1.1.39' and native['chromium']=='151.0.7922.108'
for name,(appid,kind,title,arch) in expected.items():
    p=root/name;digest=hashlib.sha256(p.read_bytes()).hexdigest();assert digest==hashes[name]
    if kind=='native':assert info['size']==p.stat().st_size and info['sha256']==digest
    assert subprocess.check_output(['ar','t',str(p)]).decode().splitlines()==['debian-binary','control.tar.gz','data.tar.gz']
    import io
    with tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['ar','p',str(p),'control.tar.gz'])),mode='r:gz') as f:
        control=f.extractfile('control').read().decode();assert 'Package: '+appid+'\n' in control and 'Version: '+v+'\n' in control and 'Architecture: '+arch+'\n' in control
    prefix='usr/palm/applications/'+appid+'/';pkg='usr/palm/packages/'+appid+'/packageinfo.json';members=set();files=set()
    with tempfile.TemporaryFile() as raw:
        subprocess.run(['ar','p',str(p),'data.tar.gz'],stdout=raw,check=True);raw.seek(0)
        with tarfile.open(fileobj=raw,mode='r:gz') as f:
            for m in f:
                assert m.name not in members and '..' not in m.name.split('/') and not m.name.startswith('/'),m.name;members.add(m.name)
                if m.isdir():continue
                assert m.isfile() and (m.name.startswith(prefix) or m.name==pkg),m.name;files.add(m.name)
                if m.name==prefix+'appinfo.json':
                    a=json.load(f.extractfile(m));assert a['id']==appid and a['version']==v and a['type']==kind and a['title']==title
                    if kind=='native':assert a['iconColor']=='#000000'
                elif m.name==pkg:
                    pinfo=json.load(f.extractfile(m));assert pinfo['id']==pinfo['app']==appid and pinfo['version']==v
                if kind=='web' and m.name.startswith(prefix):
                    key=m.name[len(prefix):];assert f.extractfile(m).read()==(stage/'launcher'/key).read_bytes(),key
                elif m.name==prefix+'icon.png':assert f.extractfile(m).read()==(stage/'overlay/icon.png').read_bytes()
    if kind=='web':assert files=={prefix+k for k in ('app.js','appinfo.json','index.html','icon.png','largeIcon.png')}|{pkg}
    else:assert {prefix+'browser/chrome',prefix+'bin/run',prefix+'appinfo.json',pkg}<=files
    print('PASS release',name,root.joinpath(name).stat().st_size,digest)
