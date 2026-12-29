from pathlib import Path
import json,re,hashlib
d=Path('tv026/logs');root=Path('tv026/publication/EpicPlus-TV-Lite-Compat-LAB/0.0.26')
def txt(name):return (d/name).read_text()
def summary(name):
    for line in txt(name).splitlines():
        if line.startswith('SUMMARY '):return json.loads(line[8:])
    return None
def capacity(name):
    text=txt(name);out=[]
    for match in re.finditer(r'(PASS|FAIL) (?:025|026) (\d+) \{\s*initial: \{ total: (\d+), bad: (\d+), visible: (\d+) \},\s*settled: \{ total: \d+, bad: (\d+), visible: (\d+) \},\s*ms: (\d+),\s*jump: \{ total: \d+, bad: (\d+), visible: (\d+) \}',text):
        v=match.groups();out.append(dict(zip(('result','width','total','initial_bad','initial_visible_bad','settled_bad','settled_visible_bad','settled_ms','jump_bad','jump_visible_bad'),[v[0]]+list(map(int,v[1:])))))
    return out
functional={p.stem[6:]:int(p.read_text().strip()) for p in sorted(d.glob('final-*.exit'))}
for x in ['focus','modern-focus']:functional.pop(x,None) # inherited script read 024/025, not final candidate
optional={p.stem:int(p.read_text().strip()) for p in sorted(d.glob('*repeat.exit'))}
for x in ['mse-live-final','focus-exact79','focus-exact-modern','guard-browser-final']:optional[x]=int(txt(x+'.exit').strip())
result={'date':'2026-12-29','version':'0.0.26','package_sha256':'4a8b9fbfe4169b5f510aeaaa51151a9a9f4bbf80fd0c4a9de774b138781bae8f','package_bytes':128738,'previous_candidate_sha256':'979a9cb2322fe5f9c747f115fd754156ee0526eaea795f8b9e52c6719dee71b6','baseline':'0.0.25','previous_candidate_functional_exit_codes':functional,'previous_candidate_additional_exit_codes':optional,
'guard_logic_tests':[x for x in txt('revised-live-guard.log').splitlines() if x.startswith('PASS ')],
'guard_browser':[x for x in txt('revised-guard-browser.log').splitlines() if x.startswith('PASS ')],
'transport_budget':txt('revised-budget.log').strip(),
'capacity':{n:capacity(n+'.log') for n in ['final-capacity025','final-capacity026','capacity025-repeat','capacity026-repeat']},
'media':{'previous_candidate_300s':summary('mse-live-final.log'),'revised_candidate_180s':summary('revised-mse.log'),'baseline_120s':summary('final-mse025.log')},
'preaudit':{'synthetic_short_video_drops':2,'4k_initial_visible_bad':56,'geometry_exit_fixture_fixed':True,'preaudit_mse_300s_frame_drops':103}}
lines=txt('mse-live-final.log').splitlines()
start=json.loads(next(l[6:] for l in lines if l.startswith('START ')))
end=[json.loads(l[7:]) for l in lines if l.startswith('SAMPLE ')][3]
result['media']['previous_candidate_first_120s']={'seconds':end['time']-start['time'],'frames':end['frames']-start['frames'],'drops':end['dropped']-start['dropped']}
for run in ('a','b'):
    for v in ('025','026'):
        a=json.loads((d/f'stress-{v}-79-{run}.json').read_text())
        result.setdefault('previous_candidate_navigation_stress',{})[v+run]={k:a[k] for k in ('normal','stress','frames','begin','end','mutationCycles')}
        result['previous_candidate_navigation_stress'][v+run].update({'geometry_cases':len(a['geometry']),'failed_actions':len(a['failedActions']),'js_errors':len(a['jsErrors'])})
        if v=='025':g=a['geometry']
        else:result['previous_candidate_navigation_stress']['geometry_exact_equal_'+run]=g==a['geometry']
for x in ['focus-exact79','focus-exact-modern']:
    data=txt(x+'.log').splitlines()
    result.setdefault('focus_exact',{})[x]=next((json.loads(y[7:]) for y in data if y.startswith('RESULT ')),None)
result['revised_navigation_stress']={}
for key in ('026-revised-a','025-revised-b','026-revised-b'):
    version,tag=key.split('-',1)
    a=json.loads((d/f'stress-{version}-79-{tag}.json').read_text())
    info={k:a[k] for k in ('normal','stress','frames','begin','end','mutationCycles','bySection','byType')}
    info.update({'geometry_cases':len(a['geometry']),'failed_actions':len(a['failedActions']),'js_errors':len(a['jsErrors'])})
    result['revised_navigation_stress'][key]=info
    if key=='025-revised-b':baseline=a['geometry']
    elif key=='026-revised-b':result['revised_navigation_stress']['geometry_exact_equal_b']=baseline==a['geometry']
result['revised_exit_codes']={n:int(txt(n+'.exit')) for n in ('stress026-revised-a','stress025-revised-b','stress026-revised-b','revised-mse')}
result['publication']={'channel':'independent_validation','branch':'epic-lg-0.0.26-validacion','main_catalog_unchanged':True,'p99_global_gate_passed':False,'physical_lg_validated':False}
result['revised_css']=txt('revised-css.log').strip()
result['catalogue_validation']=txt('catalogue-revised.log').strip()
root.joinpath('RESULTADOS-0.0.26.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:result[k] for k in ('revised_navigation_stress','media')},ensure_ascii=False,indent=2))
