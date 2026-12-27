import os,subprocess,time,socket,json,pathlib,signal
root=pathlib.Path(__file__).resolve().parent
sdk=root.parent/'lg-official-lab';r=sdk/'runtime';lib=r/'usr/lib/x86_64-linux-gnu';ld=lib/'ld-linux-x86-64.so.2';v=sdk/'emulator/Emulator/v6.0.0/LG_webOS_TV_Emulator.vmdk'
env=os.environ.copy();env.update(HOME=str(sdk/'sdk-home'),TMPDIR=str(root/'tmp'),PATH=str(sdk/'cli/node_modules/.bin')+':'+env['PATH'])
args=[str(ld),'--library-path',str(lib),str(r/'usr/bin/qemu-system-x86_64'),'-L',str(r/'usr/share/qemu'),'-accel','tcg,thread=multi','-machine','pc','-cpu','max','-smp','2','-m','2048','-drive',f'file={v},format=vmdk,if=ide,snapshot=on','-boot','c','-vga','std','-display','none','-audiodev','none,id=snd0','-device','AC97,audiodev=snd0','-usb','-device','usb-tablet','-nic','user,model=e1000,mac=08:00:27:19:27:e5,restrict=on,hostfwd=tcp:127.0.0.1:6622-:22,hostfwd=tcp:127.0.0.1:9998-:9998,hostfwd=tcp:127.0.0.1:19001-:19001','-qmp','tcp:127.0.0.1:4444,server=on,wait=off','-serial',f'file:{root/"logs/official-serial.log"}','-no-reboot']
def log(*a):print(*a,flush=True)
def cli(a,t=45):
 try:
  x=subprocess.run(a,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=t);log('CLI',a[0],x.returncode,x.stdout[:1200]);return x
 except Exception as e:log('CLI ERROR',a[0],type(e).__name__,str(e));return None
with open(root/'logs/official-qemu.log','w') as err:
 try: proc=subprocess.Popen(args,env=env,stdout=err,stderr=err)
 except Exception as e:log('VM launch blocked',e);raise SystemExit(1)
 try:
  start=time.monotonic();ready=False
  while time.monotonic()-start<210 and proc.poll() is None:
   try:
    with socket.create_connection(('127.0.0.1',6622),3) as s:
     s.settimeout(3);h=s.recv(128)
     if h.startswith(b'SSH-'):log('SSH ready',round(time.monotonic()-start));ready=True;break
   except OSError:pass
   log('VM boot elapsed',round(time.monotonic()-start),'seconds');time.sleep(7)
  if not ready:log('BLOCKED: no official emulator developer transport; QEMU code',proc.poll());raise SystemExit(2)
  # Use only SDK-supplied documented developer keys, no root or modification of emulator/SDK.
  authenticated=False
  for key in ['webos_emul_2021','webos_emul.cli-backup','webos_emul_legacy']:
   res=cli(['ssh','-F','/dev/null','-p','6622','-i',str(sdk/'sdk-home/.ssh'/key),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','ConnectTimeout=10','-o','StrictHostKeyChecking=accept-new','-o','UserKnownHostsFile='+str(root/'home/known_hosts_emulator'),'-o','HostKeyAlgorithms=+ssh-rsa','-o','PubkeyAcceptedAlgorithms=+ssh-rsa','developer@127.0.0.1','id'],20)
   if res and res.returncode==0:authenticated=True;log('Official developer SSH authenticated');break
  if not authenticated:log('BLOCKED: developer SSH did not authenticate using SDK keys');raise SystemExit(3)
  # Software CPU emulation can expose SSH before the UI is ready. Allow it to settle.
  log('Waiting 60 seconds for UI services to settle in software emulation');time.sleep(60)
  # Existing SDK emulator registration; check control first, no live external media.
  res=cli(['ares-install','--device','emulator','--list'],30)
  if not res or res.returncode:log('BLOCKED: official SDK list failed');raise SystemExit(4)
  control=next((sdk/'probe/packages').glob('*control*.ipk'));cid='com.local.epicplus.tv.emuprobe.control'
  res=cli(['ares-install','--device','emulator',str(control)],45)
  if not res or res.returncode:log('BLOCKED: control install failed after boot stabilization');raise SystemExit(5)
  res=cli(['ares-launch','--device','emulator',cid],120)
  if not res or res.returncode:log('BLOCKED: official SDK could not launch even the independent control');raise SystemExit(6)
  cli(['ares-launch','--device','emulator','--close',cid],20)
  pkg=next((root/'package').glob('*.ipk'));app='com.local.epicplus.tv.lite.compatservice'
  res=cli(['ares-install','--device','emulator',str(pkg)],45)
  if not res or res.returncode:log('BLOCKED: candidate install failed');raise SystemExit(7)
  res=cli(['ares-launch','--device','emulator',app],120)
  if not res or res.returncode:log('BLOCKED: candidate launch failed');raise SystemExit(8)
  time.sleep(8)
  try:
   import urllib.request
   op=urllib.request.build_opener(urllib.request.ProxyHandler({})); ts=json.loads(op.open('http://127.0.0.1:9998/json/list',timeout=3).read());own=[t for t in ts if t.get('type')=='page' and app in t.get('url','')];log('Owned inspector target count',len(own))
  except Exception as e:log('Inspector unavailable',type(e).__name__)
  cli(['ares-launch','--device','emulator','--close',app],20)
  log('SDK launch returned, external site/playback/hardware not validated in offline VM')
 finally:
  if proc.poll() is None:
   proc.terminate()
   try:proc.wait(8)
   except subprocess.TimeoutExpired:proc.kill()
