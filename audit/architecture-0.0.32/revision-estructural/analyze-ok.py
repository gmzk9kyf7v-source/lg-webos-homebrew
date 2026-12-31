#!/usr/bin/env python3
import gzip,json,glob,collections,statistics
from pathlib import Path
logs=Path(__file__).parent/'logs'
def opening(p):
 return json.loads(gzip.open(p,'rt').read())
report={}
for f in sorted(logs.glob('oktrace-*.json')):
 if not Path(str(f)[:-5]+'.trace.json.gz').is_file():continue
 basename=str(f)[:-5];r=json.loads(f.read_text());events=opening(basename+'.trace.json.gz')['traceEvents'];p=opening(basename+'.cpuprofile.gz');n={v['id']:v for v in p['nodes']};parent={}
 for nd in n.values():
  for child in nd.get('children',[]):parent[child]=nd['id']
 samples=[];tm=p['startTime']
 for nn,dt in zip(p['samples'],p['timeDeltas']):
  tm+=dt;samples.append((tm,dt,nn))
 marks={}
 for e in events:
  if str(e.get('name','')).startswith('audit-ok-'):marks[e['name']]=e
 def key(nd):
  cf=nd.get('callFrame',{});return f"{cf.get('functionName','')} {cf.get('url','')}:{cf.get('lineNumber',-1)+1}:{cf.get('columnNumber',-1)+1}"
 def stack(nn):
  r=[]
  while nn in n and len(r)<8:r.append(key(n[nn]));nn=parent.get(nn,-1)
  return ' <- '.join(r)
 rows=[]
 for row in r['rows']:
  name=f"{row['id']}-{row['section']}";down=marks.get('audit-ok-down-'+name);click=marks.get('audit-ok-click-'+name);raf=marks.get('audit-ok-raf-'+name)
  if not (down and click and raf):continue
  lo,hi=down['ts'],raf['ts'];mid=click['ts'];pid,tid=down['pid'],down['tid'];ev=collections.defaultdict(float);profiles=collections.defaultdict(float)
  for e in events:
   if e.get('pid')!=pid or e.get('tid')!=tid or e.get('ph')!='X' or not e.get('dur'):continue
   overlap=max(0,min(e['ts']+e['dur'],hi)-max(e['ts'],lo));
   if overlap:ev[e['name']]+=overlap/1000
  for tm,dt,nn in samples:
   overlap=max(0,min(tm,hi)-max(tm-dt,lo));
   if overlap:profiles[stack(nn)]+=overlap/1000
  rows.append({'section':row['section'],'id':row['id'],'clickMs':round((mid-lo)/1000,3),'rafMs':round((hi-lo)/1000,3),'eventsMs':dict(sorted(ev.items(),key=lambda x:-x[1])[:20]),'stacksMs':dict(sorted(profiles.items(),key=lambda x:-x[1])[:12])})
 print(f.name,'matched',len(rows),'/',len(r['rows']),'trace range', (marks.get('audit-ok-down-1-pelis',{}).get('ts'),p['startTime'],p['endTime']))
 for row in sorted(rows,key=lambda x:-x['clickMs'])[:3]:print(json.dumps(row,ensure_ascii=False))
 report[r['v']+'-'+r['run']]=rows
(logs/'oktrace-analysis.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
