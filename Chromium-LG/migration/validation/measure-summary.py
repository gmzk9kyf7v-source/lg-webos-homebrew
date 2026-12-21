#!/usr/bin/env python3
"""Offline summary of the external TSV sampler, no source URLs or personal data."""
import argparse, json, statistics, math, re, io
from pathlib import Path
def open_trial(path):
    if not path.is_file():raise ValueError('regular trial file required')
    limit=16*1024*1024
    with path.open('rb') as f:
        data=f.read(limit+1)
    if len(data)>limit:raise ValueError('trial exceeds 16 MiB')
    return io.StringIO(data.decode('ascii'))

def num(s):
    if s=='NA':return None
    if not re.fullmatch(r'[0-9]{1,20}',s):raise ValueError('invalid unsigned counter')
    n=int(s)
    if n>=2**64:raise ValueError('counter out of range')
    return n

def uptime(s):
    if s=='NA':return None
    if not re.fullmatch(r'[0-9]{1,15}(?:[.][0-9]{1,9})?',s):raise ValueError('invalid uptime')
    return float(s)

def parse(lines):
    lines=iter(lines)
    header=next(lines, '').rstrip('\r\n').split('\t')
    if len(header)!=4 or header[0]!='EPIC_METRICS' or header[1] not in ('1','2','3') or header[2] not in ('stable','lab'):raise ValueError('invalid header')
    version=int(header[1])
    interval=num(header[3])
    if interval is None or not 5<=interval<=60: raise ValueError('invalid interval')
    data=[];current=None
    for line in lines:
        x=line.rstrip('\r\n').split('\t')
        if x[0]=='S' and len(x)==(7 if version==1 else 11) and current is None:
            if len(data)>=720: raise ValueError('too many samples')
            pids=set()
            current={'index':num(x[1]),'uptime':uptime(x[2]),'ticks':num(x[3]),'avail':num(x[4]),'mem':num(x[5]),'swap':num(x[6]),'procs':{},'peer_count':None}
            if current['index']!=len(data)+1:raise ValueError('sample order')
            current.update(zip(('swap_total','pswpin','pswpout','psi_full'),map(num,x[7:]) if version>=2 else (None,)*4))
        elif x[0]=='P' and len(x)==8 and current and num(x[1])==current['index']:
            key=(num(x[2]),num(x[3]))
            if None in key or key[0]==0 or key[0] in pids: raise ValueError('invalid process identity')
            pids.add(key[0])
            current['procs'][key]=tuple(num(v) for v in x[4:])
        elif x[0]=='E' and len(x)==(3 if version==3 else 2) and current and num(x[1])==current['index']:
            if version==3:current['peer_count']=num(x[2])
            if current['index']!=len(data)+1:raise ValueError('sample order')
            if current['uptime'] is not None and (not math.isfinite(current['uptime']) or current['uptime']<0): raise ValueError('invalid uptime')
            if current['avail'] is not None and current['mem'] is not None and current['avail']>current['mem']: raise ValueError('invalid available memory')
            if current['swap'] is not None and current['swap_total'] is not None and current['swap']>current['swap_total']:raise ValueError('invalid swap free')
            data.append(current);current=None
        else: raise ValueError('malformed row')
    return header,interval,data,current is not None

def summarize(lines):
    header,interval,data,incomplete=parse(lines)
    return summarize_data(header,interval,data,incomplete)

def summarize_data(header,interval,data,incomplete):
    # Ignore interrupted last sample, never treat missing values/absent browser as zero.
    rss=[];swap=[];cpu=[];globalavail=[];globalused=[];swap_in=[];swap_out=[];pressure=[];turnover=0
    for i,s in enumerate(data):
        p=s['procs']
        if s['avail'] is not None:globalavail.append(s['avail']/1024)
        if p and all(v[2] is not None for v in p.values()):rss.append(sum(v[2] for v in p.values())/1024)
        if p and all(v[3] is not None for v in p.values()):swap.append(sum(v[3] for v in p.values())/1024)
        if s['swap'] is not None and s['swap_total'] is not None:globalused.append((s['swap_total']-s['swap'])/1024)
        if i==0:continue
        prev=data[i-1];q=prev['procs']
        # The global counters are independent of browser/process turnover.
        if s['uptime'] is not None and prev['uptime'] is not None and s['uptime']>prev['uptime']:
            elapsed=s['uptime']-prev['uptime']
            for key,series in (('pswpin',swap_in),('pswpout',swap_out),('psi_full',pressure)):
                a,b=s[key],prev[key]
                if a is None or b is None or a<b:continue
                rate=(a-b)/elapsed
                if key=='psi_full':
                    rate/=10000 # microseconds per second to percent
                    if rate>100:continue
                if math.isfinite(rate):series.append(rate)
        if not p or not q or p.keys()!=q.keys():turnover+=1;continue
        if s['ticks'] is None or prev['ticks'] is None or s['ticks']<=prev['ticks']:continue
        if s['uptime'] is None or prev['uptime'] is None or not math.isfinite(s['uptime']) or not math.isfinite(prev['uptime']) or s['uptime']<=prev['uptime']:continue
        pairs=[(v[:2],q[k][:2]) for k,v in p.items()]
        if any(None in a or None in b or a[0]<b[0] or a[1]<b[1] for a,b in pairs):continue
        deltap=sum(sum(a)-sum(b) for a,b in pairs);deltat=s['ticks']-prev['ticks']
        if deltap>deltat:continue
        cpu.append(100*deltap/deltat)
    def stats(x):
        return {'valid':len(x),'median':round(statistics.median(x),2),'p95':round(sorted(x)[math.ceil(.95*len(x))-1],2)} if x else {'valid':0,'median':None,'p95':None}
    return {'variant':header[2],'format_version':int(header[1]),'interval_seconds':interval,'completed_samples':len(data),'incomplete_tail':incomplete,'browser_present_samples':sum(bool(s['procs']) for s in data),'opposite_browser_checked_samples':sum(s['peer_count'] is not None for s in data),'opposite_browser_detected_samples':sum(s['peer_count'] is not None and s['peer_count']>0 for s in data),'rss_sum_MiB_shared_pages_may_be_counted_multiple_times':stats(rss),'swap_sum_MiB':stats(swap),'cpu_percent_total_system_capacity_stable_process_set_only':stats(cpu),'process_turnover_or_absent_intervals_excluded':turnover,'system_available_MiB_not_app_consumption':stats(globalavail),'system_swap_used_MiB_not_app_consumption':stats(globalused),'system_swap_in_pages_per_second':stats(swap_in),'system_swap_out_pages_per_second':stats(swap_out),'system_memory_full_stall_percent':stats(pressure),'GPU_utilization':None,'note':'No PSS, GPU, launch or media metrics. CPU excludes intervals with process turnover. Global swap/PSI counters do not identify the browser as the cause. Rates use elapsed uptime and exclude missing or reset counters; page size not assumed. RSS can double count shared pages. Compare equal trials; no missing values are zeros.'}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('trial',type=Path);a=p.parse_args()
    try:
        with open_trial(a.trial) as f:print(json.dumps(summarize(f),indent=2,allow_nan=False))
    except (OSError,ValueError,OverflowError) as e:
        print(json.dumps({'error':str(e)},indent=2))
        raise SystemExit(2)
