"""Regression tests for the actual shell guard, bounded flash snapshots, unchanged launch and security settings."""
from pathlib import Path
import tempfile, subprocess, os, json
root=Path(__file__).resolve().parents[1]
s=(root/'overlay/bin/run.sh').read_text()
guard=s[s.index('          uint() {'):s.index("\n\tif ! grep -q 'guard=off'",s.index('          uint() {'))]
tail=s[s.index('copy_small_if_changed() {'):s.index('\n\t\t  printf',s.index('copy_small_if_changed() {'))]
with tempfile.TemporaryDirectory(dir=root) as tmp:
 t=Path(tmp); p=t/'meminfo'
 def avail(body,expected):
  p.write_text(body)
  result=subprocess.run(['sh','-c',guard+'\nif available_mb "$MEM"; then echo "$a"; else echo invalid; fi'],env={'MEM':str(p),'PATH':'/usr/bin:/bin'},capture_output=True,check=True)
  assert result.stdout.decode().strip()==expected,(body,result)
 avail('MemTotal: 1881924 kB\nMemAvailable: 622148 kB\n','607')
 avail('MemTotal: 1881924 kB\nMemAvailable: 0 kB\n','0')
 for body in ['','MemTotal: 1881924 kB\n','MemAvailable: 0 kB\n','MemTotal: 1881924 kB\nMemAvailable: bad kB\n','MemTotal: 1881924 kB\nMemAvailable: -1 kB\n','MemTotal: 1881924 kB\nMemAvailable: 2000000 kB\n','MemTotal: 0 kB\nMemAvailable: 0 kB\n','MemTotal: 1881924 kB\nMemAvailable: 00 kB\n']:
  avail(body,'invalid')
 assert 'n=0 lf= lu= lw=' in s
 assert 'GMB=12 GST=25 GSW=8000 GHI=100' in s
 ram=t/'ram';flash=t/'flash';ram.mkdir();flash.mkdir()
 env={'T':str(ram),'CL':str(flash),'PATH':'/usr/bin:/bin'}
 run=lambda:subprocess.run(['sh','-c',tail+'\nsave'],env=env,check=True)
 (ram/'browser.log').write_text('x'*200000+'\nLAST BROWSER\n')
 (ram/'media.log').write_text('x'*500000+'\nLAST MEDIA\n')
 (ram/'mem.txt').write_text('sample\n')
 run()
 for file,cap,ending in [('browser.log',131072,b'LAST BROWSER\n'),('media.log',262144,b'LAST MEDIA\n')]:
  data=(flash/file).read_bytes();assert len(data)<=cap and data.endswith(ending)
  os.utime(flash/file,ns=(10**9,10**9))
 run()
 assert all((flash/f).stat().st_mtime_ns==10**9 for f in ['browser.log','media.log'])
 (ram/'media.log').unlink();run();assert (flash/'media.log').read_bytes().endswith(b'LAST MEDIA\n')
 (ram/'browser.log').write_text('new crash\n');run();assert (flash/'browser.log').read_text()=='new crash\n'
 assert not list(flash.glob('*.new'))
 assert not list(ram.glob('.lastlog-*'))
m=json.loads((root/'overlay/ext/tvtools/manifest.json').read_text())
assert m['name']=='Epic Live Tools' and m['version']=='3.9.4'
assert (root/'overlay/ext/tvtools'/m['background']['service_worker']).exists()
assert 'KhronLive-TV-Tools' in (root/'overlay/ext/tvtools/backup.js').read_text()
for f in ['icon.png','largeIcon.png','splash.png','ext/tvtools/icons/16.png','ext/tvtools/icons/32.png','ext/tvtools/icons/48.png','ext/tvtools/icons/128.png']:
 assert (root/'overlay'/f).read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
print('PASS: invalid memory does not authorize emergency, legitimate zero retained, bounded persistent crash snapshots, no repeated flash writes for unchanged logs, identity stable')
