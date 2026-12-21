from pathlib import Path
import tempfile,subprocess,os,json,sys,hashlib
# Input must be the exact source file from the pinned upstream tag, not a local TV.
assert len(sys.argv)==2, "Usage: python3 profile-probe.py /path/to/v1.1.38/source/package/run.sh"
raw=Path(sys.argv[1]).read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='f37a7f74dc98f5757f6c4632e6144911e6ed0cd8', "Unexpected upstream source"
s=raw.decode()
a=s.index('\tLX="$S/profile/Default/Local Extension Settings/$TVT"',s.index('# Memory profile (TV Tools 2.7.0'))
b=s.index('\tunset CN_LOADER_RETRY',a)+len('\tunset CN_LOADER_RETRY')
script=s[a:b].replace('/proc/meminfo','"$MEMINFO"')
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp); S=t/'data'; T=t/'tmp'; TVT='ikkplgnegbekkbamfelhaeahnaddgnma'; LX=S/'profile/Default/Local Extension Settings'/TVT;T.mkdir();LX.mkdir(parents=True)
 info=t/'meminfo'; log=LX/'00001.log'
 env={**os.environ,'S':str(S),'T':str(T),'TVT':TVT,'MEMINFO':str(info)}
 def run(name,free,total=1838,settings=None,retry=False):
  if settings is not None:log.write_text(json.dumps(settings,separators=(',',':')))
  info.write_text(('' if total is None else f'MemTotal: {total*1024} kB\n')+('' if free is None else f'MemAvailable: {free*1024} kB\n'))
  subprocess.run(['sh','-c',script],env={**env,'CN_LOADER_RETRY':'1' if retry else '0'},check=True,capture_output=True,text=True)
  profile=(T/'profile.txt').read_text().strip();state=dict(l.split('=',1) for l in (S/'memprofile').read_text().splitlines());print(name,profile,state);return profile,state
 assert run('fresh auto',310,settings={'memProfile':'auto'})[0].startswith('profile full')
 assert run('one low start',210)[1]['low']=='1'
 assert run('loader retry does not add strike',210,retry=True)[1]['low']=='1'
 assert run('second low start',210)[0].startswith('profile saver')
 assert run('memory recovered, auto remains saver',500)[0].startswith('profile saver')
 assert run('explicit reset auto',500,settings={'memProfile':'auto','memReset':'a'*32})[0].startswith('profile full')
 assert run('missing available',None)[0].startswith('profile full')
 assert run('legacy lite off',100,settings={'lite':'off'})[0].startswith('profile full')
 assert run('legacy lite on',500,settings={'lite':'on'})[0].startswith('profile saver')
 assert run('unknown total, no available, auto',None,None,settings={'memProfile':'auto','memReset':'b'*32})[0].startswith('profile saver')
print('PASS source-extracted profile selection with synthetic meminfo and settings text; not physical TV nor LevelDB parser certification')
