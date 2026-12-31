#!/usr/bin/env python3
import json,statistics,hashlib,sys
from pathlib import Path
D=Path(__file__).parent;R=D/'logs';P=D.parent;err=[]
def check(x,name):
 print(('PASS ' if x else 'BLOCK ')+name)
 if not x:err.append(name)
def get(v,rep):return json.loads((R/f'stress-{v}-79-{rep}.json').read_text())
a=[get('032',r) for r in 'AB'];b=[get('C01R',r) for r in 'AB']
for d in a+b:
 check(d['normal']['total']==110 and d['stress']['total']==d['mutationCycles']==126 and d['throttle']==2 and d['normal']['failed']==d['stress']['failed']==len(d['jsErrors'])==0,'fixed workload '+d['version'])
check(all(d['geometry']==a[0]['geometry'] for d in a+b),'exact geometry five viewports')
def metrics(d): return {'normal_p95':d['normal']['actions']['p95'],'normal_p99':d['normal']['actions']['p99'],'stress_p95':d['stress']['actions']['p95'],'stress_p99':d['stress']['actions']['p99'],'stress_frame_p95':d['stress']['nextFrame']['p95'],'JS_s':d['beforeGC']['script']-d['begin']['script'],'layout_s':d['beforeGC']['layout']-d['begin']['layout'],'heap_GC':d['end']['heap']}
for k in metrics(a[0]):
 x=[metrics(d)[k] for d in a];y=[metrics(d)[k] for d in b];u=statistics.median(x);v=statistics.median(y)
 print(k,x,y,'medians',round(u,5),round(v,5),'delta%',round(100*(v/u-1),2));check(v<=u*1.1,k+' median +10% screen')
for v in ['032','C01R']:
 d=json.loads((R/f'cause-{v}-1500-count-1.json').read_text());q=next(x for x in d['phases'] if x['name']=='section-switch');z={k:{m:q['after']['queries'].get(k,{}).get(m,0)-q['before']['queries'].get(k,{}).get(m,0) for m in ['calls','nodes']} for k in ['document','element']};print(v,z);check(not d['errors'],v+' structural cause test');
 if v=='C01R':check(z['document']['calls']==0,'no redundant document scans on large hidden catalogue')
base=P/'root-audit/032/data/usr/palm';cand=P/'root-structure-final/extract/usr/palm'
def tree(p):return {str(x.relative_to(p)):hashlib.sha256(x.read_bytes()).hexdigest() for x in p.rglob('*') if x.is_file()}
x,y=tree(base),tree(cand);diff=[k for k in sorted(x.keys()|y.keys()) if x.get(k)!=y.get(k)];check(len(diff)==2 and any(k.endswith('/early-script.js') for k in diff) and any(k.endswith('/webOSUserScripts/userScript.js') for k in diff),'packed diff exactly two adaptation copies');check((P/'root-audit/032/sources/source/05-input-navigation.js.part').read_bytes()==(P/'root-structure-final/source/05-input-navigation.js.part').read_bytes(),'focus C02 excluded')
print('MATRIX SCREEN:', 'BLOCKED' if err else 'PASS (provisional only)')
tests=P/'root-structure-final/logs'; files=list(tests.glob('validation-*.exit'));print('Regression scripts:',len(files),'pass',sum(f.read_text().strip()=='0' for f in files));
for f in sorted(files):
 if f.read_text().strip()!='0':print('REGRESSION UNRESOLVED',f.stem)
print('NO PUBLISH. Physical LG and full-length playback pending; any stress/functional regression blocks promotion.')
sys.exit(1 if err or len(files)<37 or any(f.read_text().strip()!='0' for f in files) else 0)
