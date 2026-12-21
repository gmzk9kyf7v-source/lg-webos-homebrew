#!/usr/bin/env python3
"""Prove the baseline remains byte-exact and test LAB-specific failure paths."""
import hashlib, json, os, subprocess, sys, tempfile
from pathlib import Path
base,lab=map(Path,sys.argv[1:])
def src(root,p):return (root/p).read_bytes()
# Only the deliberate hardware-policy and worker-version changes differ.
stable_ext=base/'overlay/ext/tvtools';lab_ext=lab/'overlay/ext/tvtools'
oldfiles={p.relative_to(stable_ext) for p in stable_ext.rglob('*') if p.is_file()}
newfiles={p.relative_to(lab_ext) for p in lab_ext.rglob('*') if p.is_file()}
assert newfiles-oldfiles=={Path('worker-lab-011.js')} and not oldfiles-newfiles
changed={str(p) for p in oldfiles if (stable_ext/p).read_bytes()!=(lab_ext/p).read_bytes()}
assert changed=={'bg.js','settings.js','manifest.json'},changed
oldbg=(stable_ext/'bg.js').read_text();newbg=(lab_ext/'bg.js').read_text()
assert oldbg[:oldbg.index('fetch(chrome.runtime.getURL("hw.json"))')]==newbg[:newbg.index('// LAB: an unavailable')]
assert oldbg[oldbg.index('// USER AGENT'):]==newbg[newbg.index('// USER AGENT'):]
assert (stable_ext/'settings.js').read_text().replace('hardware:r.hardware!==false','hardware:r.hardware===true&&typeof r.hwH264==="boolean"')==(lab_ext/'settings.js').read_text()

before=json.loads((stable_ext/'manifest.json').read_text());after=json.loads((lab_ext/'manifest.json').read_text())
assert {**before,'version':'3.9.6','background':{'service_worker':'worker-lab-011.js'}}==after
run=src(lab,'overlay/bin/run.sh').decode();stable=src(base,'overlay/bin/run.sh').decode()
assert '[ "$ID" = "com.local.khronlive.lab" ] || exit 78' in run
assert 'handover-wait' not in run and 'org.nativechromium.browser' not in run
assert 'user-data-dir="$S/profile"' in run
for marker in ['--mse-video-buffer-size-limit-mb=40 --mse-audio-buffer-size-limit-mb=6','--disk-cache-size=33554432','--max-old-space-size=192 --optimize-for-size$JS_LITE','--isolate-origins=https://challenges.cloudflare.com','CN_MEM_MODERATE_MB:-50','CN_MEM_CRITICAL_MB:-20']:
    assert marker in run and marker in stable
for a,b in [('# KhronLive 0.3.0:', '\n\t# Free memory for TV Tools'),('          uint() {','\n\t# Hardware video')]:
    expected=stable[stable.index(a):stable.index(b,stable.index(a))]
    actual=run[run.index(a):run.index(b,run.index(a))]
    if a.startswith('# KhronLive'):
        actual=actual[:actual.index('\n\tif ! lab_require_extension;')]
    assert expected==actual,a
assert src(lab,'launcher/appinfo.json')!=src(base,'launcher/appinfo.json')
info=json.loads(src(lab,'launcher/appinfo.json'));assert info['id']=='com.local.epicplus.tv.lab' and info['version']=='0.1.1'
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
        r=subprocess.run(['sh','-c',guard+'\n'+opts+'\nlab_load_options\n'+cmd],env={**env,**extra},check=True,capture_output=True,text=True)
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
    option('memprofile=saver\nmemprofile=$(touch '+str(t/'bad')+')\n');assert profile()=='legacy baseline' and not (t/'bad').exists()
    option('memprofile=legacy\n');assert profile()=='legacy baseline'
    cmd='lab_native_options; printf "%s|%s|%s|%s|%s|%s" "$CN_TV_HDR" "$CN_MEDIA_ES_AUDIO" "$LAB_STORAGE" "$CN_WEBOS_NAV_RECLAIM" "$CN_TVTOOLS_MEMORY" "$LAB_NTP_OFF"'
    cap={'LAB_HDR_REPLY':str(ram/'hdr.reply.current'),'CN_MEDIA_HDR':'1','CN_NDL_API':'new','CN_MEDIA_ES_AUDIO':'aac,opus,ac3,eac3','CN_TVTOOLS_MEMORY':'bad','CN_WEBOS_NAV_RECLAIM':'1'}
    option('');assert shell(cmd,**cap)=='0|aac,opus||||'
    option('hdr=on\ndolby=on\nstorage=in-process\nnavtrim=on\nnewtab=lite\n')
    assert shell(cmd,**cap)=='0|aac,opus,ac3,eac3|--webos-in-process-storage|1||,NtpOneGoogleBar,NtpFooter'
    (ram/'hdr.reply.current').write_text('{"returnValue":true,"configs":{"tv.model.supportHDR":true}}')
    assert shell(cmd,**cap).startswith('1|')
    assert shell(cmd,**{**cap,'CN_NDL_API':'old'}).startswith('0|')
    option('hdr=off\ndolby=off\nstorage=separate\nnavtrim=off\nnewtab=classic\n')
    assert shell(cmd,**cap)=='0|aac,opus||||'
    option('');assert shell(cmd,**{**cap,'CN_MEDIA_ES_AUDIO':'opus'})=='0|opus||||'
    # Auto transitions reset the previous low-memory decision; corrupt, missing
    # or explicitly ambiguous settings cannot advance/reset a healthy state.
    sample(1800,190);option('memprofile=auto\n')
    assert profile()=='full auto';assert profile()=='medium auto'
    option('memprofile=full\n');assert profile()=='full manual'
    sample(1800,500);option('memprofile=auto\n');assert profile()=='full auto'
    sample(1800,190);assert profile()=='full auto';assert profile()=='medium auto'
    sample(900,600);assert profile()=='saver auto'
    sample(1800,500);assert profile()=='full auto'
    before=(flash/'lab-memprofile').read_bytes()
    option('memprofile=auto\nmemprofile=saver\n')
    assert profile()=='legacy baseline' and before==(flash/'lab-memprofile').read_bytes()
    option('memprofile=auto\n'+'x'*260)
    assert profile()=='legacy baseline' and before==(flash/'lab-memprofile').read_bytes()
    option('memprofile=auto\n');assert profile()=='full auto'
    # Native retry must not consume a second low-memory start.
    sample(1800,190);assert profile()=='full auto';assert profile(CN_LOADER_RETRY='1')=='full auto'
    assert profile()=='medium auto'
    # Memprofile Medium/Saver has real light NTP behavior, independent of Lite.
    option('memprofile=medium\n')
    assert shell('lab_profile "$MEM"; '+cmd,**cap).endswith('|,NtpOneGoogleBar,NtpFooter')
    option('memprofile=medium\nnewtab=classic\n');assert shell('lab_profile "$MEM"; '+cmd,**cap).endswith('||')
    option('memprofile=medium\nnewtab=classic\nnewtab=lite\n');assert shell('lab_profile "$MEM"; '+cmd,**cap).endswith('||')
    # Explicit native pressure-disable always wins over a saver purge.
    option('cachetrim=saver\n')
    assert shell('lab_native_options; echo "$CN_MEM_PURGE_MB"',CN_MEM_PURGE_MB='1',CN_MEM_CRITICAL_MB='1')=='1'
    assert shell('lab_native_options; echo "$CN_MEM_PURGE_MB"')=='250'
    option('hdr=on\ndolby=on\n')
    good='{"returnValue":true,"configs":{"tv.model.supportHDR":true}}'
    reply=ram/'hdr.reply.current'
    for malformed in ['','{"returnValue":false,"configs":{"tv.model.supportHDR":true}}',
            '{"returnValue":true,"configs":{"tv.model.supportHDR":false},"other":{"tv.model.supportHDR":true}}',
            '{"returnValue":true,"configs":{"tv.model.supportHDR":true,"tv.model.supportHDR":false}}',
            good[:-1],good+'x','{"returnValue":true,"configs":{"tv.model.support HDR":true}}',
            good+' '*2048]:
        reply.write_text(malformed);assert shell(cmd,**cap).startswith('0|'),malformed[:100]
    reply.write_text(' { "configs": { "tv.model.supportHDR": true },\n"returnValue": true } ')
    assert shell(cmd,**cap).startswith('1|')
    assert shell(cmd,**{**cap,'LAB_HDR_REPLY':str(ram/'hdr.reply.absent')}).startswith('0|')
    option('hdr=on\nhdr=off\ndolby=on\ndolby=off\n')
    assert shell(cmd,**cap).startswith('0|aac,opus|')
    option('hdr=on\ndolby=on\n'+'x'*260)
    assert shell(cmd,**cap).startswith('0|aac,opus|')
    option('dolby=on\n');assert shell(cmd,**{**cap,'CN_NDL_API':'old'}).startswith('0|aac,opus|')
    # Actual extension readiness check and atomic hardware snapshot.
    extension=flash/'ext/tvtools';extension.mkdir(parents=True)
    env.update(EXT=str(extension),D=str(t/'package'),V='0.1.1',X='test')
    for name in ['manifest.json','worker-lab-011.js','page.js','bridge.js']:
        (extension/name).write_text('test')
    package=t/'package/ext/tvtools';package.mkdir(parents=True)
    (package/'manifest.json').write_text('test')
    (flash/'ext/.version').write_text('0.1.1 test')
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='ready'
    (flash/'ext/.version').write_text('0.1.0 old')
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='refused'
    (flash/'ext/.version').write_text('0.1.1 test')
    (extension/'manifest.json').write_text('corrupt')
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='refused'
    (extension/'manifest.json').write_text('test')
    (extension/'worker-lab-011.js').unlink()
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='refused'
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi',EXT=str(lab/'overlay/ext/tvtools'))=='refused'
    assert shell("""lab_write_hw '{"hardware":false,"lowmem":true}'; cat "$EXT/hw.json" """)=='{"hardware":false,"lowmem":true}'
    # Unchanged snapshot must not rewrite flash; failure leaves the old file.
    hw=extension/'hw.json';os.utime(hw,ns=(10**9,10**9))
    shell("""lab_write_hw '{"hardware":false,"lowmem":true}'""");assert hw.stat().st_mtime_ns==10**9
    assert not list(extension.glob('.hw.lab.*'))
    assert '$EXTRA "$@"' not in run and '"$T/browser.flags"' not in run
    assert 'lab_write_hw "$HWJ" ||' in run
    print('PASS: independent identity, no profile handover, frozen playback code; limited capability/manifest delta, preserved flags and guards, memory profile/retry/reset/input/rollback, native A/B feature gates')
