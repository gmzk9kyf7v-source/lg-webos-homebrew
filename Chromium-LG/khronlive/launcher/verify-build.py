"""Build and verify blue launcher using the exact main-tree icons; create release metadata."""
import hashlib, json, pathlib, shutil, subprocess, sys, tarfile, io
launcher=pathlib.Path(sys.argv[1]).resolve();out=pathlib.Path(sys.argv[2]).resolve()
def blob_sha(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
for name,sha in [('icon.png','49513c06f5695e2103712086b520ebd265f90f23'),('largeIcon.png','54939dda1cee2cee2a2ba68d3dedd6a5ee249115')]:
 assert blob_sha(launcher/name)==sha,name
# Update fixture in detached main checkout only, not public catalog
base=launcher.parent
catalog=json.loads((base/'repo.json').read_text())
item=next(x for x in catalog['packages'] if x['id']=='com.local.epicplus.tv')
item['manifestUrl']='https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/com.local.epicplus.tv_0.6.2.manifest.json'
browser=next(x for x in catalog['packages'] if x['id']=='com.local.khronlive')
browser['manifestUrl']='https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/com.local.khronlive_1.5.2.manifest.json'
(base/'com.local.khronlive_1.5.2.manifest.json').write_text(json.dumps({'id':'com.local.khronlive','version':'1.5.2'}))
(base/'repo.json').write_text(json.dumps(catalog))
old=json.loads((base/'com.local.epicplus.tv.manifest.json').read_text());old['version']='0.6.2'
(base/'com.local.epicplus.tv_0.6.2.manifest.json').write_text(json.dumps(old))
subprocess.run(['node',str(launcher/'launcher.test.js')],check=True)
subprocess.run([sys.executable,str(launcher/'build.py')],check=True)
name='com.local.epicplus.tv_0.6.2_all.ipk';package=base/name
assert subprocess.check_output(['ar','t',str(package)]).decode().splitlines()==['debian-binary','control.tar.gz','data.tar.gz']
with tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['ar','p',str(package),'data.tar.gz'])),mode='r:gz') as f:
 prefix='usr/palm/applications/com.local.epicplus.tv/'
 assert {m.name for m in f if m.isfile()}=={prefix+k for k in ['app.js','appinfo.json','index.html','icon.png','largeIcon.png']}|{'usr/palm/packages/com.local.epicplus.tv/packageinfo.json'}
 assert all(m.mode==(0o755 if m.isdir() else 0o644) for m in f.getmembers())
 info=json.load(f.extractfile(prefix+'appinfo.json'))
 assert info['id']=='com.local.epicplus.tv' and info['version']=='0.6.2' and info['title']=='Epic+ TV (web)'
 for k in ['app.js','appinfo.json','index.html','icon.png','largeIcon.png']:
  assert f.extractfile(prefix+k).read()==(launcher/k).read_bytes()
 p=json.load(f.extractfile('usr/palm/packages/com.local.epicplus.tv/packageinfo.json'))
 assert p['id']==p['app']==info['id'] and p['version']==info['version']
 src=(launcher/'app.js').read_text()
 assert "browser='com.local.khronlive'" in src and 'io.github.sarahahzub.chromium' not in src
 assert "'start51'" in src and "'favorites51'" in src
with tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['ar','p',str(package),'control.tar.gz'])),mode='r:gz') as f:
 c=f.extractfile('control').read().decode();assert 'Package: com.local.epicplus.tv\n' in c and 'Version: 0.6.2\n' in c and 'Architecture: all\n' in c
out.mkdir(parents=True,exist_ok=True);shutil.copyfile(package,out/name)
info=dict(id=info['id'],version=info['version'],title=info['title'],architecture='all',target='com.local.khronlive',blueIconsUnchanged=True,size=package.stat().st_size,sha256=hashlib.sha256(package.read_bytes()).hexdigest())
(out/'launcher-build-info.json').write_text(json.dumps(info,indent=2)+'\n');print(json.dumps(info,indent=2))
