import importlib.util, pathlib, os, subprocess,tempfile
here=pathlib.Path(__file__).parent
spec=importlib.util.spec_from_file_location('measure',here/'measure-summary.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
with tempfile.TemporaryDirectory() as d:
 p=pathlib.Path(d);proc=p/'proc';proc.mkdir();exe=p/'com.local.khronlive.lab/browser/chrome';exe.parent.mkdir(parents=True);exe.write_bytes(b'fake');exe.chmod(0o700)
 (proc/'uptime').write_text('10.00 2.00\n');(proc/'stat').write_text('cpu 100 0 200 700 0 0 0 0 0 0\n');(proc/'meminfo').write_text('MemTotal: 1800000 kB\nMemAvailable: 600000 kB\nSwapFree: 500000 kB\n')
 pid=proc/'123';pid.mkdir();(pid/'exe').symlink_to(exe)
 fields=['S']+['0']*19;fields[11]='20';fields[12]='5';fields[19]='88'
 (pid/'stat').write_text('123 (chrome ) test) '+' '.join(fields)+'\n');(pid/'status').write_text('VmRSS: 51200 kB\nVmSwap: 1024 kB\n')
 fake=proc/'456';fake.mkdir();(fake/'exe').symlink_to('/bin/sh')
 out=subprocess.check_output(['sh',str(here/'measure-webos.sh'),str(exe),'5','1'],text=True,env={**os.environ,'EPIC_PROC_FIXTURE':str(proc)})
 assert 'P\t1\t123\t88\t20\t5\t51200\t1024' in out and '\t456\t' not in out
 report=m.summarize(iter(out.splitlines()));assert report['browser_present_samples']==1 and report['rss_sum_MiB_shared_pages_may_be_counted_multiple_times']['median']==50
 # Same PID/start, then reused PID, then no process; incomplete tail omitted.
 trial=out+'S\t2\t15.0\t1500\t600000\t1800000\t500000\nP\t2\t123\t88\t65\t10\t61440\t2048\nE\t2\nS\t3\t20.0\t2000\t600000\t1800000\t500000\nP\t3\t123\t99\t2\t1\tNA\tNA\nE\t3\nS\t4\t25.0\t2500\t600000\t1800000\t500000\nE\t4\nS\t5\t30.0\t3000\t600000\t1800000\t500000\n'
 report=m.summarize(iter(trial.splitlines()));assert report['completed_samples']==4 and report['incomplete_tail'];assert report['cpu_percent_total_system_capacity_stable_process_set_only']=={'valid':1,'median':10,'p95':10};assert report['process_turnover_or_absent_intervals_excluded']==2 and report['rss_sum_MiB_shared_pages_may_be_counted_multiple_times']['valid']==2
 print('PASS LAB external metrics: exact executable, counters, PID reuse/turnover, missing values, partial sample, no GPU inference')
