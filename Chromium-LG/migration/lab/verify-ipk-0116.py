#!/usr/bin/env python3
"""Independent static audit of actual 0.1.16 package against hash-pinned upstream."""
import hashlib,json,os,re,subprocess,sys,tarfile,tempfile
from pathlib import Path
assert __debug__
stage,ipk,original=map(Path,sys.argv[1:4])
reference=json.loads((Path(__file__).parent/'native-1.1.38.json').read_text())
sha='8f88f62812f9b6793bdc79c212d65fbb89d7c3cfe21489b1f222287c36510e87'
assert original.stat().st_size==118280444 and hashlib.sha256(original.read_bytes()).hexdigest()==sha
oldid='io.github.sarahahzub.chromium'; newid='com.local.khronlive.lab'
def inventory(package,appid,validate=None):
    files={};prefix=f'usr/palm/applications/{appid}/';pkg=f'usr/palm/packages/{appid}/packageinfo.json'
    with subprocess.Popen(['ar','p',str(package),'data.tar.gz'],stdout=subprocess.PIPE) as proc:
        with tarfile.open(fileobj=proc.stdout,mode='r|gz') as archive:
            for m in archive:
                if m.isdir():continue
                assert m.isfile() and '..' not in m.name.split('/') and not m.name.startswith('/'),m.name
                assert m.name.startswith(prefix) or m.name==pkg,m.name
                key=m.name[len(prefix):] if m.name.startswith(prefix) else 'PACKAGEINFO'
                assert key not in files,key
                data=archive.extractfile(m).read();files[key]=[oct(m.mode),hashlib.sha256(data).hexdigest()]
                if validate:validate(key,m,data)
        proc.stdout.read();assert proc.wait()==0
    return files
native=inventory(original,oldid)
overlay={f.relative_to(stage/'overlay').as_posix():f for f in (stage/'overlay').rglob('*') if f.is_file()}
expected={k:v for k,v in native.items() if k not in overlay and k not in ('appinfo.json','PACKAGEINFO') and not k.startswith('ext/tvtools/')}
# Frozen 1.1.38 inventory is an independent guard against unexpected native files/ABI changes. 1.1.39 has same Chromium revision.
assert set(expected)==set(reference['native_and_locale'])-{'browser/locales/es.pak'},set(expected)^set(reference['native_and_locale'])
needed=set();elf=[]
with tempfile.TemporaryDirectory() as tmp:
    def validate(key,m,data):
        if key in expected:
            assert [oct(m.mode),hashlib.sha256(data).hexdigest()]==expected[key],key
            if data.startswith(b'\x7fELF'):
                assert data[:7]==b'\x7fELF\x01\x01\x01' and data[18:20]==b'\x28\x00' and int.from_bytes(data[36:40],'little') & 0xff000600==0x05000200,key
                binary=Path(tmp)/'binary';binary.write_bytes(data);elf.append(key)
                dyn=subprocess.check_output(['readelf','-dW',binary],text=True,env={**os.environ,'LC_ALL':'C'})
                needed.update(re.findall(r'Shared library: \[([^]]+)\]',dyn))
                if key=='browser/chrome':
                    for tag in [reference['chromium'],'webos-in-process-storage','CN_WEBOS_NAV_RECLAIM','CN_MEDIA_ES_AUDIO','CN_TV_HDR','CN_TVTOOLS_MEMORY','ikkplgnegbekkbamfelhaeahnaddgnma/home.html']:assert tag.encode() in data,tag
                if key=='bin/run':
                    for tag in [b'CN_MEDIA_ES_AUDIO',b'CN_MEDIA_HDR',b'CN_NDL_API',b'CN_LOADER_RETRY']:assert tag in data,tag
        elif key in overlay:assert data==overlay[key].read_bytes(),key
        elif key in ('appinfo.json','PACKAGEINFO'):
            info=json.loads(data);assert info['id']==newid and info['version']=='0.1.16'
            if key=='appinfo.json':assert info['main']=='bin/run' and info['type']=='native'
            else:assert info['app']==newid
        else:raise AssertionError(key)
    files=inventory(ipk,newid,validate)
assert set(files)==set(expected)|set(overlay)|{'appinfo.json','PACKAGEINFO'}
assert len(elf)==15 and sorted(n for n in needed if 'lib/'+n not in expected)==reference['external_sonames']
# Spanish locale donor is the same known digest, not a new unverified file.
assert files['browser/locales/es.pak']==reference['native_and_locale']['browser/locales/es.pak']
assert subprocess.check_output(['ar','t',str(ipk)]).decode().splitlines()==['debian-binary','control.tar.gz','data.tar.gz']
print('PASS ARM ELF32/EABI5, unchanged upstream native bytes, pinned locale, ABI inventory, overlay and package IDs; physical LG pending')
(Path(stage)/'dist/native-verified.json').write_text(json.dumps({'port':'1.1.39','chromium':reference['chromium'],'upstreamSHA256':sha,'native':expected,'external_sonames':reference['external_sonames']},indent=2)+'\n')
