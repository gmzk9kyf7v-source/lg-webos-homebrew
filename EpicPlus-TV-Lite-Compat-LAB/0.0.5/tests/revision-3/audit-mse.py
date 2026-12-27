"""Audit the recorded result without changing app/player. Exit 2 for incomplete run."""
import json,re,sys,pathlib
p=pathlib.Path(sys.argv[1]); minimum=int(sys.argv[2])
lines=p.read_text().splitlines()
rows=[json.loads(line.split(' ',1)[1]) for line in lines if line.startswith(('START ','SAMPLE '))]
if not rows: raise SystemExit('No samples')
a,b=rows[0],rows[-1]
duration=b['time']-a['time']; frames=b['frames']-a['frames']; drops=b['dropped']-a['dropped']
print('Start:',json.dumps(a,ensure_ascii=False))
print('End:',json.dumps(b,ensure_ascii=False))
print(json.dumps(dict(samples=len(rows)-1,duration=duration,frames=frames,drops=drops,startupDrops=a['dropped'],decodedFPS=frames/duration if duration else None,rotations=b['rotations']-a['rotations'],sourceOK=all(r['sourceUnchanged'] for r in rows),resolution=[a['width'],a['height']],resolutionOK=all((r['width'],r['height'])==(a['width'],a['height']) for r in rows)),ensure_ascii=False))
result=any(line.startswith('PASS ') for line in lines)
if not result: print('INCOMPLETE');sys.exit(2)
assert duration>=minimum*.98 and len(rows)-1>=minimum//30
assert frames>=duration*24 and drops<=frames*.01
assert all(not r['paused'] and r['ready']>=2 and not r['errors'] and r['sourceUnchanged'] and r['rate']==1 and r['muted'] and r['geometry']==60 and (r['width'],r['height'])==(a['width'],a['height']) for r in rows)
assert all(r['frames']>q['frames'] and r['time']>q['time'] for q,r in zip(rows,rows[1:]))
assert all(any('sin avance 0 ·' in s for s in r['adapt']) for r in rows)
assert b['rotations']-a['rotations']>=minimum*.95 and b['removes']>a['removes']
print('PASS: duration, progression, sustained frame cadence, resolution/source/rate, card geometry, absence of stalls and bounded drop ratio verified')
