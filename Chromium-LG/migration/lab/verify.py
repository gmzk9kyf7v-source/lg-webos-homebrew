#!/usr/bin/env python3
"""Prove the baseline remains byte-exact and test LAB-specific failure paths."""
import hashlib, json, os, subprocess, sys, tempfile
from pathlib import Path
base,lab=map(Path,sys.argv[1:])
def src(root,p):return (root/p).read_bytes()
assert {p.relative_to(base/'overlay/ext/tvtools') for p in (base/'overlay/ext/tvtools').rglob('*') if p.is_file()}=={p.relative_to(lab/'overlay/ext/tvtools') for p in (lab/'overlay/ext/tvtools').rglob('*') if p.is_file()}
for p in (base/'overlay/ext/tvtools').rglob('*'):
    if p.is_file(): assert p.read_bytes()==src(lab,p.relative_to(base)),p
run=src(lab,'overlay/bin/run.sh').decode();stable=src(base,'overlay/bin/run.sh').decode()
assert '[ "$ID" = "com.local.khronlive.lab" ] || exit 78' in run
assert 'handover-wait' not in run and 'org.nativechromium.browser' not in run
assert 'user-data-dir="$S/profile"' in run
for marker in ['--mse-video-buffer-size-limit-mb=40 --mse-audio-buffer-size-limit-mb=6','--disk-cache-size=33554432','--max-old-space-size=192 --optimize-for-size$JS_LITE','--isolate-origins=https://challenges.cloudflare.com','CN_MEM_MODERATE_MB:-50','CN_MEM_CRITICAL_MB:-20']:
    assert marker in run and marker in stable
for a,b in [('# KhronLive 0.3.0:', '# GPU check:'),('          uint() {','\n\t# Hardware video')]:
    assert stable[stable.index(a):stable.index(b,stable.index(a))]==run[run.index(a):run.index(b,run.index(a))],a
assert src(lab,'launcher/appinfo.json')!=src(base,'launcher/appinfo.json')
info=json.loads(src(lab,'launcher/appinfo.json'));assert info['id']=='com.local.epicplus.tv.lab' and info['version']=='0.1.0'
assert b"browser='com.local.khronlive.lab'" in src(lab,'launcher/app.js')
assert b"query('repo.json'" not in src(lab,'launcher/app.js')
# Run the actual shell functions in isolation and attempt malicious data, stale
# profile, repeated low memory, native retry, invalid memory and rollback.
guard=stable[stable.index('          uint() {'):stable.index("\n\tif ! grep -q 'guard=off'")]
opts=src(lab,'overlay/bin/lab-options.sh').decode()
with tempfile.TemporaryDirectory() as t:
    t=Path(t);ram=t/'ram';ram.mkdir();flash=t/'flash';flash.mkdir();mem=t/'meminfo'
    env={**os.environ,'T':str(ram),'S':str(flash),'MEM':str(mem)}
    def shell(cmd,**extra):
        r=subprocess.run(['sh','-c',guard+'\n'+opts+'\n'+cmd],env={**env,**extra},check=True,capture_output=True,text=True)
        return r.stdout.strip()
    def option(text): (ram/'media.opts').write_text(text)
    def sample(total,free):mem.write_text(f'MemTotal: {total*1024} kB\nMemAvailable: {free*1024} kB\n')
    def profile(**extra):return shell('lab_profile "$MEM"; printf "%s %s" "$LAB_PROFILE" "$LAB_REASON"',**extra)
    sample(1800,500);option('');assert profile()=='legacy baseline'
    option('memprofile=auto\n');assert profile()=='full auto'
    sample(1800,190);assert profile()=='full auto';assert profile(CN_LOADER_RETRY='1')=='full auto'
    assert profile()=='medium auto'; assert profile()=='medium auto';assert profile()=='saver auto'
    sample(1800,500);assert profile()=='saver auto'
    option('memprofile=auto\nmemreset='+'a'*32+'\n');assert profile()=='full auto'
    before=(flash/'lab-memprofile').read_bytes();mem.write_text('MemAvailable: 999 kB\n')
    assert profile()=='legacy invalid-memory' and before==(flash/'lab-memprofile').read_bytes()
    option('memprofile=saver\nmemprofile=$(touch '+str(t/'bad')+')\n');assert profile()=='saver manual' and not (t/'bad').exists()
    option('memprofile=legacy\n');assert profile()=='legacy baseline'
    cmd='lab_native_options; printf "%s|%s|%s|%s|%s|%s" "$CN_TV_HDR" "$CN_MEDIA_ES_AUDIO" "$LAB_STORAGE" "$CN_WEBOS_NAV_RECLAIM" "$CN_TVTOOLS_MEMORY" "$LAB_NTP_OFF"'
    cap={'CN_MEDIA_HDR':'1','CN_NDL_API':'new','CN_MEDIA_ES_AUDIO':'aac,opus,ac3,eac3','CN_TVTOOLS_MEMORY':'bad','CN_WEBOS_NAV_RECLAIM':'1'}
    option('');assert shell(cmd,**cap)=='0|aac,opus||||'
    option('hdr=on\ndolby=on\nstorage=in-process\nnavtrim=on\nnewtab=lite\n')
    assert shell(cmd,**cap)=='0|aac,opus,ac3,eac3|--webos-in-process-storage|1||,NtpOneGoogleBar,NtpFooter'
    (ram/'hdr.reply').write_text('{"returnValue":true,"configs":{"tv.model.supportHDR":true}}')
    assert shell(cmd,**cap).startswith('1|')
    assert shell(cmd,**{**cap,'CN_NDL_API':'old'}).startswith('0|')
    option('hdr=off\ndolby=off\nstorage=separate\nnavtrim=off\nnewtab=classic\n')
    assert shell(cmd,**cap)=='0|aac,opus||||'
    option('');assert shell(cmd,**{**cap,'CN_MEDIA_ES_AUDIO':'opus'})=='0|opus||||'
    print('PASS: independent identity, no profile handover, byte-identical extension, preserved flags and guards, memory profile/retry/reset/input/rollback, native A/B feature gates')
