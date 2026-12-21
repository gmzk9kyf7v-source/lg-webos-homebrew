#!/usr/bin/env python3
import importlib.util
import pathlib
import tempfile
import os
import subprocess
import unittest

here=pathlib.Path(__file__).parent
spec=importlib.util.spec_from_file_location('compare',here/'measure-compare.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

def trial(label,*,version=3,interval=10,rows=7,peer=None,absent=None,gap=None,reset=None,mem=1800000,swap_total=600000,low_coverage=False):
    text=f'EPIC_METRICS\t{version}\t{label}\t{interval}\n'
    for i in range(1,rows+1):
        up=100+i*interval+(100 if gap is not None and i>=gap else 0)
        lab=label=='lab'
        v=100*i if reset is None or i<reset else 2*(i-reset)
        mem_avail=(500000 if lab else 400000)+i*1024
        text+=f'S\t{i}\t{up}\t{1000*i}\t{mem_avail}\t{mem}\t{500000 if lab else 450000}\t{swap_total}\t{v}\t{v*2}\t{v*1000}\n'
        if i!=absent:
            pid=123 if not low_coverage or i%2 else 124
            text+=f'P\t{i}\t{pid}\t88\t{20*i}\t{5*i}\t{51200 if lab else 61440}\t2048\n'
        pc=1 if i==peer else 0
        text+=f'E\t{i}'+(f'\t{pc}' if version==3 else '')+'\n'
    return text.splitlines()

def run(a=None,b=None,**kw):
    return m.compare(a if a is not None else trial('stable'),b if b is not None else trial('lab'),min_minutes=kw.pop('min_minutes',1),same_conditions=kw.pop('same_conditions',True),**kw)

class Compare(unittest.TestCase):
    def test_matched(self):
        r=run();self.assertTrue(r['eligible_resource_comparison'])
        self.assertEqual(r['metrics']['rss_sum_MiB_shared_pages_may_be_counted_multiple_times']['median_delta_lab_minus_stable'],-10)
        self.assertEqual(r['metrics']['system_swap_in_pages_per_second']['median_delta_lab_minus_stable'],0)
        self.assertGreater(r['metrics']['system_available_MiB_not_app_consumption']['minimum_delta_lab_minus_stable'],0)
        self.assertEqual(r['stable']['elapsed_seconds'],60)
        self.assertEqual(r['stable']['report']['opposite_browser_checked_samples'],7)
    def test_long_session_and_cli(self):
        a,b=trial('stable',interval=30,rows=601),trial('lab',interval=30,rows=601)
        r=run(a,b,min_minutes=300);self.assertTrue(r['eligible_resource_comparison'])
        self.assertEqual(r['lab']['elapsed_seconds'],18000)
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d);stable=root/'stable.tsv';lab=root/'lab.tsv'
            stable.write_text("\n".join(a)+"\n");lab.write_text("\n".join(b)+"\n")
            args=['python3',str(here/'measure-compare.py'),str(stable),str(lab),'--min-minutes','300']
            blocked=subprocess.run(args,capture_output=True,text=True)
            self.assertEqual(blocked.returncode,2)
            result=subprocess.run(args+['--same-conditions'],capture_output=True,text=True)
            self.assertEqual(result.returncode,0)
            import json
            self.assertTrue(json.loads(result.stdout)['eligible_resource_comparison'])
    def test_blocked(self):
        cases=[
            (trial('stable',version=2),trial('lab'),'opposite_browser_observation_unavailable'),
            (trial('stable',peer=3),trial('lab'),'opposite_browser_detected'),
            (trial('stable',absent=3),trial('lab'),'browser_absent_samples'),
            (trial('stable',gap=3),trial('lab'),'irregular_uptime_intervals'),
            (trial('stable',rows=4),trial('lab'),'too_short'),
            (trial('stable',interval=15),trial('lab'),'different_sampling_intervals'),
            (trial('stable',mem=1900000),trial('lab'),'different_total_ram'),
            (trial('stable',swap_total=650000),trial('lab'),'different_swap_capacity'),
            (trial('lab'),trial('stable'),'wrong_variant'),
            (trial('stable'),trial('lab',rows=20),'different_elapsed_duration'),
            (trial('stable'),trial('lab')+['S\t8\t180\t9000\t400000\t1800000\t500000\t600000\t0\t0\t0'],'incomplete_tail'),
        ]
        for a,b,reason in cases:
            with self.subTest(reason=reason):
                r=run(a,b);self.assertFalse(r['eligible_resource_comparison'])
                self.assertIn(reason,r['pair_reasons']+r['stable']['reasons']+r['lab']['reasons'])
                self.assertTrue(all(not v['usable'] and v['median_delta_lab_minus_stable'] is None for v in r['metrics'].values()))
        self.assertFalse(run(same_conditions=False)['eligible_resource_comparison'])
        a=trial('stable');a[3]='E\t1\tNA'
        r=run(a);self.assertIn('unknown_opposite_browser_observation',r['stable']['reasons'])
    def test_coverage(self):
        r=run(b=trial('lab',low_coverage=True))
        self.assertTrue(r['eligible_resource_comparison'])
        cpu=r['metrics']['cpu_percent_total_system_capacity_stable_process_set_only']
        self.assertFalse(cpu['usable']);self.assertEqual(cpu['lab_coverage_percent'],0);self.assertIsNone(cpu['median_delta_lab_minus_stable'])
        r=run(b=trial('lab',reset=4));self.assertFalse(r['metrics']['system_swap_in_pages_per_second']['usable'])
    def test_lab_pair(self):
        classic=trial('lab')
        adaptive=[row.replace('\t51200\t2048','\t40960\t2048') for row in trial('lab')]
        good=run(classic,adaptive,lab_maintenance=True)
        self.assertTrue(good['eligible_resource_comparison'])
        self.assertTrue(good['maintenance_order_manually_attested'])
        self.assertEqual(good['comparison'],'adaptive_minus_classic')
        self.assertNotIn('stable',good)
        for key in ['classic','adaptive']:
            self.assertEqual(good[key]['report']['variant'],'lab')
        metric=good['metrics']['rss_sum_MiB_shared_pages_may_be_counted_multiple_times']
        self.assertEqual(metric['median_delta_adaptive_minus_classic'],-10)
        self.assertNotIn('median_delta_lab_minus_stable',metric)
        self.assertFalse(run(classic,adaptive)['eligible_resource_comparison'])
        for a,b,ack in [(classic,adaptive,False),(classic,classic,True),
                        (trial('stable'),adaptive,True),(trial('lab',peer=3),adaptive,True),
                        (trial('lab',version=2),adaptive,True),(trial('lab',absent=4),adaptive,True)]:
            result=run(a,b,lab_maintenance=True,same_conditions=ack)
            self.assertFalse(result['eligible_resource_comparison'])
            self.assertTrue(all(not v['usable'] and v['median_delta_adaptive_minus_classic'] is None
                                for v in result['metrics'].values()))
        with tempfile.TemporaryDirectory() as d:
            first,second=[pathlib.Path(d)/(k+'.tsv') for k in ('classic','adaptive')]
            first.write_text('\n'.join(classic)+'\n');second.write_text('\n'.join(adaptive)+'\n')
            def cli(b):
                return subprocess.run(['python3',str(here/'measure-compare.py'),str(first),str(b),
                                       '--lab-maintenance','--min-minutes','1','--same-conditions'],capture_output=True,text=True)
            self.assertEqual(cli(second).returncode,0)
            self.assertEqual(cli(first).returncode,2)
            second.write_text('\r\n'.join(classic)+'\r\n')
            self.assertIn('identical_trial_data',cli(second).stdout)
            with second.open('wb') as f:f.truncate(16*1024*1024+1)
            self.assertIn('exceeds 16 MiB',cli(second).stdout)

    def test_require_some_browser_coverage(self):
        missing=trial('lab')
        for i,row in enumerate(missing):
            if row.startswith('P\t'):missing[i]='\t'.join(row.split('\t')[:4]+['NA']*4)
        result=run(b=missing)
        self.assertIn('no_comparable_browser_metric',result['pair_reasons'])
        self.assertFalse(result['eligible_resource_comparison'])
        self.assertFalse(any(v['usable'] for v in result['metrics'].values()))
        for option in ({'same_conditions':'false'},{'lab_maintenance':1},{'min_minutes':True}):
            with self.assertRaises(ValueError):run(**option)
    def test_sampler_peer(self):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d);proc=root/'proc';proc.mkdir()
            stable=root/'com.local.khronlive/browser/chrome';lab=root/'com.local.khronlive.lab/browser/chrome'
            for f in (stable,lab):f.parent.mkdir(parents=True);f.write_bytes(f.name.encode());f.chmod(0o700)
            for name,data in {'uptime':'10.00 2.00\n','stat':'cpu 100 0 200 700 0 0 0 0 0 0\n','meminfo':'MemTotal: 1800000 kB\nMemAvailable: 600000 kB\nSwapFree: 500000 kB\nSwapTotal: 600000 kB\n'}.items():(proc/name).write_text(data)
            for i,exe in [(123,stable),(456,lab),(789,lab)]:
                pid=proc/str(i);pid.mkdir();(pid/'exe').symlink_to(exe)
                fields=['S']+['0']*19;fields[11]='20';fields[12]='5';fields[19]='88'
                (pid/'stat').write_text(f'{i} (chrome ) test) '+' '.join(fields)+'\n');(pid/'status').write_text('VmRSS: 51200 kB\nVmSwap: 1024 kB\n')
            env={**os.environ,'EPIC_PROC_FIXTURE':str(proc)}
            args=['sh',str(here/'measure-webos.sh'),str(stable),'5','1']
            out=subprocess.check_output(args+[str(lab)],text=True,env=env)
            self.assertIn('EPIC_METRICS\t3\tstable\t5',out);self.assertIn('E\t1\t2',out)
            self.assertIn('P\t1\t123',out);self.assertNotIn('P\t1\t456',out);self.assertNotIn('P\t1\t789',out)
            result=m.summary.summarize(out.splitlines());self.assertEqual(result['opposite_browser_detected_samples'],1)
            legacy=subprocess.check_output(args,text=True,env=env);self.assertIn('EPIC_METRICS\t2\tstable\t5',legacy)
            for extra in [str(stable),'',str(root/'com.local.khronlive.lab/not-chrome')]:
                self.assertNotEqual(subprocess.run(args+[extra],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode,0)
            for i in (456,789):(proc/str(i)/'exe').unlink()
            no_peer=subprocess.check_output(args+[str(lab)],text=True,env=env)
            self.assertIn('E\t1\t0',no_peer)
if __name__=='__main__':unittest.main()
