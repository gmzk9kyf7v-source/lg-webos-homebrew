#!/usr/bin/env python3
"""Compare matched external Epic Live trials; never certify playback or causality."""
import argparse
import importlib.util
import json
import math
from pathlib import Path

spec = importlib.util.spec_from_file_location('measure_summary', Path(__file__).with_name('measure-summary.py'))
summary = importlib.util.module_from_spec(spec)
spec.loader.exec_module(summary)

# These are quality gates for the measurement, not device performance limits.
METRICS = {
    'rss_sum_MiB_shared_pages_may_be_counted_multiple_times': ('samples','RSS summed (shared pages may be counted twice)'),
    'swap_sum_MiB': ('samples','Browser VmSwap summed'),
    'cpu_percent_total_system_capacity_stable_process_set_only': ('intervals','CPU (% total capacity, stable process set only)'),
    'system_available_MiB_not_app_consumption': ('samples','System RAM available (MiB)'),
    'system_swap_used_MiB_not_app_consumption': ('samples','System swap occupied (MiB)'),
    'system_swap_in_pages_per_second': ('intervals','System swap-in (pages/s)'),
    'system_swap_out_pages_per_second': ('intervals','System swap-out (pages/s)'),
    'system_memory_full_stall_percent': ('intervals','System full-memory stall (%)'),
}

def inspect_trial(parsed, expected, min_minutes):
    header,interval,data,incomplete=parsed
    report=summary.summarize_data(header,interval,data,incomplete)
    reasons=[]
    if header[2]!=expected:reasons.append('wrong_variant')
    if header[1]!='3':reasons.append('opposite_browser_observation_unavailable')
    if incomplete:reasons.append('incomplete_tail')
    if len(data)<2:reasons.append('too_few_samples')
    if report['browser_present_samples']!=len(data):reasons.append('browser_absent_samples')
    if report['opposite_browser_checked_samples']!=len(data):reasons.append('unknown_opposite_browser_observation')
    if report['opposite_browser_detected_samples']>0:reasons.append('opposite_browser_detected')
    uptimes=[s['uptime'] for s in data]
    elapsed=None
    bad_intervals=0
    if len(data)>=2 and all(u is not None for u in uptimes):
        elapsed=uptimes[-1]-uptimes[0]
        bad_intervals=sum(not (0.8*interval<=b-a<=1.5*interval+1) for a,b in zip(uptimes,uptimes[1:]))
        if bad_intervals:reasons.append('irregular_uptime_intervals')
    else:
        reasons.append('missing_uptime')
    if elapsed is None or elapsed<min_minutes*60:reasons.append('too_short')
    mem={s['mem'] for s in data}
    if len(mem)!=1 or None in mem or 0 in mem:reasons.append('unknown_or_changed_total_ram')
    swap={s['swap_total'] for s in data if s['swap_total'] is not None}
    if len(swap)>1:reasons.append('changed_swap_capacity')
    available=[s['avail']/1024 for s in data if s['avail'] is not None]
    return {
        'report':report,'reasons':reasons,'elapsed_seconds':round(elapsed,2) if elapsed is not None else None,
        'irregular_intervals':bad_intervals,'mem_total_KiB':next(iter(mem)) if len(mem)==1 else None,
        'swap_total_KiB':next(iter(swap)) if len(swap)==1 else None,
        'min_system_available_MiB':round(min(available),2) if available else None,
        'p05_system_available_MiB':round(sorted(available)[max(0,math.ceil(.05*len(available))-1)],2) if available else None,
    }

def compare(stable_lines,lab_lines,*,min_minutes=60,same_conditions=False,lab_maintenance=False):
    if type(min_minutes) is not int or not 1<=min_minutes<=360:raise ValueError('min_minutes 1..360')
    if type(same_conditions) is not bool or type(lab_maintenance) is not bool:raise ValueError('boolean options required')
    left,right=('classic','adaptive') if lab_maintenance else ('stable','lab')
    suffix=right+'_minus_'+left
    # Mode is an explicit human attestation. Do not edit the executable labels
    # in the TSV, infer the setting from memory usage, or reuse a single trial.
    first,second=summary.parse(stable_lines),summary.parse(lab_lines)
    a=inspect_trial(first,'lab' if lab_maintenance else 'stable',min_minutes)
    b=inspect_trial(second,'lab',min_minutes)
    reasons=[]
    if not same_conditions:reasons.append('same_conditions_not_attested')
    if first[2] and first[2]==second[2]:reasons.append('identical_trial_data')
    if a['report']['interval_seconds']!=b['report']['interval_seconds']:reasons.append('different_sampling_intervals')
    if a['mem_total_KiB']!=b['mem_total_KiB']:reasons.append('different_total_ram')
    if a['swap_total_KiB'] is not None and b['swap_total_KiB'] is not None and a['swap_total_KiB']!=b['swap_total_KiB']:reasons.append('different_swap_capacity')
    ea,eb=a['elapsed_seconds'],b['elapsed_seconds']
    if ea is not None and eb is not None and abs(ea-eb)>max(2*a['report']['interval_seconds'],.05*max(ea,eb)):reasons.append('different_elapsed_duration')
    coverage={}
    for metric,(kind,_) in METRICS.items():
        def fraction(trial):
            n=trial['report']['completed_samples']-(kind=='intervals')
            return trial['report'][metric]['valid']/n if n>0 else 0
        coverage[metric]=(fraction(a),fraction(b))
    if not any(min(coverage[key])>=.9 for key in METRICS if not key.startswith('system_')):
        reasons.append('no_comparable_browser_metric')
    eligible=not reasons and not a['reasons'] and not b['reasons']
    deltas={}
    for metric,(_,label) in METRICS.items():
        av,bv=a['report'][metric],b['report'][metric]
        ac,bc=coverage[metric]
        sufficient=ac>=.9 and bc>=.9 and av['median'] is not None and bv['median'] is not None
        # CPU can lose samples to routine PID-set churn. Show coverage, never
        # substitute zero or pretend the observed subset represents all CPU.
        deltas[metric]={
            'label':label,left+'_coverage_percent':round(100*ac,1),right+'_coverage_percent':round(100*bc,1),
            'usable':eligible and sufficient,
            'median_delta_'+suffix:round(bv['median']-av['median'],2) if eligible and sufficient else None,
            'p95_delta_'+suffix:round(bv['p95']-av['p95'],2) if eligible and sufficient else None,
            'reason':None if eligible and sufficient else 'trial_not_comparable' if not eligible else 'insufficient_metric_coverage',
        }
    # For available RAM lower tail is useful; no p95-only false reassurance.
    if deltas['system_available_MiB_not_app_consumption']['usable']:
        deltas['system_available_MiB_not_app_consumption'].update(
            {'minimum_delta_'+suffix:round(b['min_system_available_MiB']-a['min_system_available_MiB'],2),
            'p05_delta_'+suffix:round(b['p05_system_available_MiB']-a['p05_system_available_MiB'],2)})
    return {'eligible_resource_comparison':eligible,'pair_reasons':reasons,left:a,right:b,'metrics':deltas,
            'comparison':suffix,'maintenance_order_manually_attested':lab_maintenance and same_conditions,
            'quality_attested_same_conditions':same_conditions,
            'note':'A comparable resource trial is not a playback or migration pass. Confirm one browser only and readable proc exe links; zero detected peer processes does not prove absence in inaccessible or unsampled intervals. Same content, quality, device, conditions and session phase must be checked manually. Global swap/PSI are not attributable to Epic Live; RSS overlaps shared pages; no GPU or frame rate measured. Negative delta only means a lower observed metric, not automatic improvement.'}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('baseline',type=Path);p.add_argument('candidate',type=Path)
    p.add_argument('--lab-maintenance',action='store_true',
                   help='Two separate LAB trials in confirmed classic then adaptive order, instead of stable then LAB')
    p.add_argument('--min-minutes',type=int,default=60)
    p.add_argument('--same-conditions',action='store_true',help='You checked the manual matched-trial protocol (not inferred by software)')
    a=p.parse_args()
    try:
        # Sampling output is small; bound untrusted inputs before reading.
        if a.baseline.samefile(a.candidate):raise ValueError("two different trial files required")
        with summary.open_trial(a.baseline) as first,summary.open_trial(a.candidate) as second:
            result=compare(first,second,min_minutes=a.min_minutes,same_conditions=a.same_conditions,lab_maintenance=a.lab_maintenance)
        print(json.dumps(result,indent=2,allow_nan=False))
        return 0 if result['eligible_resource_comparison'] else 2
    except (OSError,ValueError,OverflowError) as e:
        print(json.dumps({'eligible_resource_comparison':False,'error':str(e)},indent=2))
        return 2
if __name__=='__main__':raise SystemExit(main())
