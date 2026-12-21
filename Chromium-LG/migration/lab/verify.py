#!/usr/bin/env python3
"""Prove the baseline remains byte-exact and test LAB-specific failure paths."""
import hashlib, json, os, subprocess, sys, tempfile
from safety import harden
from options_lab import options_delta
from vod_delta import DELTAS
import memory_delta
from pathlib import Path
base,lab=map(Path,sys.argv[1:])
def src(root,p):return (root/p).read_bytes()
# Restrict the overlay delta to explicit LAB additions. Playback, DNR,
# settings schema, manifest permissions and hardware-independent logic remain.
stable_ext=base/'overlay/ext/tvtools';lab_ext=lab/'overlay/ext/tvtools'
oldfiles={p.relative_to(stable_ext) for p in stable_ext.rglob('*') if p.is_file()}
newfiles={p.relative_to(lab_ext) for p in lab_ext.rglob('*') if p.is_file()}
assert newfiles-oldfiles=={Path(x) for x in ('worker-lab-0115.js','maintenance-lab.js','trust-lab.js','mutation-lab.js','lab-health-ui.js','lab-config.js','home-policy.js','home-worker.js','home.html','lab-home.html','lab-home.css','lab-home.js')} and not oldfiles-newfiles
changed={str(p) for p in oldfiles if (stable_ext/p).read_bytes()!=(lab_ext/p).read_bytes()}
assert changed=={'bg.js','settings.js','ui.js','manifest.json','options.html','options.js',*DELTAS},changed
for name,delta in DELTAS.items():assert delta((stable_ext/name).read_text())==(lab_ext/name).read_text(),name
oldbg=(stable_ext/'bg.js').read_text();newbg=(lab_ext/'bg.js').read_text()
assert oldbg[:oldbg.index('fetch(chrome.runtime.getURL("hw.json"))')].replace('var old=await chrome.storage.local.get(Object.keys(values));','var old=await klReadOnly(()=>chrome.storage.local.get(Object.keys(values)));').replace('"backup.js");','"backup.js", "maintenance-lab.js", "trust-lab.js", "mutation-lab.js", "home-policy.js", "home-worker.js");')==newbg[:newbg.index('// LAB: an unavailable')]
def outside_alarm(s):return s[s.index('// USER AGENT'):s.index('var klAlarmPending=false')]+s[s.index('// Same-tab frame requests'):]
expected=outside_alarm(oldbg)
expected=expected.replace('var stored=await chrome.storage.session.get(keys);','var stored=await klReadOnly(()=>chrome.storage.session.get(keys));').replace('var tabs=await chrome.tabs.query({});','var tabs=await klReadOnly(()=>chrome.tabs.query({}));')
a=expected.index('async function tryDiscard(');b=expected.index('async function safeDiscard(',a)
expected=expected[:a]+expected[a:b].replace('await chrome.tabs.get(id)','await klReadOnly(()=>chrome.tabs.get(id))')+expected[b:]
a=expected.index('async function klAuthorizeRecovery(');b=expected.index('// Recovery messages only',a)
expected=expected[:a]+expected[a:b].replace('await chrome.tabs.get(tabId)','await klReadOnly(()=>chrome.tabs.get(tabId))').replace('await chrome.windows.get(tab.windowId)','await klReadOnly(()=>chrome.windows.get(tab.windowId))')+expected[b:]
assert harden(expected)==outside_alarm(newbg)
assert memory_delta.settings((stable_ext/'settings.js').read_text().replace('hardware:r.hardware!==false','hardware:r.hardware===true&&typeof r.hwH264==="boolean"'))==(lab_ext/'settings.js').read_text()
assert memory_delta.ui((stable_ext/'ui.js').read_text())==(lab_ext/'ui.js').read_text()
assert options_delta((stable_ext/'options.js').read_text())==(lab_ext/'options.js').read_text()
before=json.loads((stable_ext/'manifest.json').read_text());after=json.loads((lab_ext/'manifest.json').read_text())
assert {**before,'version':'3.9.19','background':{'service_worker':'worker-lab-0115.js'}}==after
assert 'chrome_url_overrides' not in after and 'optional_permissions' not in after
assert json.loads(src(lab,'overlay/bin/lab-newtab.json'))=={
    **after,
    'optional_permissions':['topSites','favicon','search']}
assert src(lab_ext,'home.html')==src(lab_ext,'lab-home.html')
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
        expected=expected.replace('EXT=$S/ext/tvtools', 'EXT=$S/ext/tvtools\n\tlab_select_manifest\n\t[ ! -L "$S/ext" ] && [ ! -L "$EXT" ] || { echo "LAB: unsafe extension path" > "$T/start-check.log"; exit 78; }')
        expected=expected.replace('if [ "$(cat "$S/ext/.version" 2>/dev/null)" != "$V $X" ] || [ ! -f "$EXT/manifest.json" ]; then','if ! lab_require_extension; then')
        expected=expected.replace('cp -r "$D/ext/tvtools" "$NEWEXT" && [ -f "$NEWEXT/manifest.json" ]','cp -r "$D/ext/tvtools" "$NEWEXT" && lab_stage_manifest "$NEWEXT" && lab_extension_matches "$NEWEXT"')
        expected=expected.replace('\t\t\t\t\techo "$V $X" > "$S/ext/.version"\n\t\t\t\t\tKL_EXT_REFRESH=1\n\t\t\t\t\trm -rf "$OLDEXT"','\t\t\t\t\tif lab_atomic_text "$S/ext/.version" "$V $X"; then\n\t\t\t\t\t\tKL_EXT_REFRESH=1\n\t\t\t\t\t\trm -rf "$OLDEXT"\n\t\t\t\t\telse\n\t\t\t\t\t\trm -rf "$EXT"\n\t\t\t\t\t\t[ ! -d "$OLDEXT" ] || mv "$OLDEXT" "$EXT"\n\t\t\t\t\tfi')
        expected=expected.replace('\t\t[ -f "$EXT/manifest.json" ] || EXT=$D/ext/tvtools\n\tfi','\t\t[ -f "$EXT/manifest.json" ] || EXT=$D/ext/tvtools\n\t\tif ! lab_require_extension; then\n\t\t\techo "LAB: extension copy failed; profile preserved" > "$T/start-check.log"\n\t\t\texit 78\n\t\tfi\n\tfi')
    else:
        expected=expected.replace("! grep -q 'guard=off' \"$T/media.opts\" 2>/dev/null",'[ "$LAB_GUARD" != off ]')
    assert expected==actual,a
# The staging overlay must contain precisely the black assets, while the
# untouched stable source still owns its blue artwork.
import struct
branding=Path(__file__).resolve().parent/'branding'
for folder,kind,names in [('overlay','browser',('icon.png','largeIcon.png','splash.png')),('launcher','launcher',('icon.png','largeIcon.png'))]:
    for name in names:
        b=src(lab,folder+'/'+name)
        assert b==(branding/(kind+'-'+name)).read_bytes()
        assert b!=src(base,folder+'/'+name)
        assert b[:8]==b'\x89PNG\r\n\x1a\n'
        dims=struct.unpack('>II',b[16:24])
        assert dims=={'icon.png':(80,80),'largeIcon.png':(130,130),'splash.png':(1920,1080)}[name]
assert "iconColor='#000000'" in src(lab,'repack.py').decode()
assert src(lab,'launcher/appinfo.json')!=src(base,'launcher/appinfo.json')
info=json.loads(src(lab,'launcher/appinfo.json'));assert info['id']=='com.local.epicplus.tv.lab' and info['version']=='0.1.15'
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
        r=subprocess.run(['sh','-c',guard+'\n'+opts+'\nlab_load_options\n'+cmd],env={**env,**extra},check=True,capture_output=True,text=True,timeout=10)
        return r.stdout.strip()
    def option(text): (ram/'media.opts').write_text(text)
    def sample(total,free):mem.write_text(f'MemTotal: {total*1024} kB\nMemAvailable: {free*1024} kB\n')
    bootcmd='lab_boot_options; printf "%s|%s|%s|%s|%s|%s" "$LAB_GUARD" "$LAB_PRESSURE" "$LAB_WEBGPU" "$LAB_OMNI" "$LAB_JS" "$LAB_LANG"'
    option('guard=off\nmempressure=off\nwebgpu=on\nomnibox=lite\njs=full\nlanguage=en-US\n')
    assert shell(bootcmd)=='off|off|on|lite|full|en-US'
    for invalid in ['# guard=off\nnotguard=off\nmempressure=offensive\nwebgpu=onx\njs=fuller\n',
                    'guard=off\nguard=on\nmempressure=off\nmempressure=on\njs=full\njs=lite\n',
                    'guard=off\n'+'x'*260, 'guard=off\n\x00']:
        option(invalid);assert shell(bootcmd)=='|||||',repr(invalid)
    option('guard=off\n');assert shell('lab_boot_options; printf "%s" "$LAB_GUARD"; echo guard=on > "$T/media.opts"; printf "%s" "$LAB_GUARD"')=='offoff'
    assert not list(ram.glob('.lab-options.*'))
    assert "grep -q 'guard=off'" not in run and "grep -q 'mempressure=off'" not in run
    def profile(**extra):return shell('lab_profile "$MEM"; printf "%s %s" "$LAB_PROFILE" "$LAB_REASON"',**extra)
    sample(1800,500);option('');assert profile()=='legacy baseline'
    option('memprofile=auto\n');assert profile()=='full auto'
    sample(1800,190);assert profile()=='full auto';assert profile(CN_LOADER_RETRY='1')=='full auto'
    assert profile()=='medium auto'; assert profile()=='medium auto';assert profile()=='saver auto'
    sample(1800,500);assert profile()=='saver auto'
    option('memprofile=auto\nmemreset='+'a'*32+'\n');assert profile()=='full auto'
    # Reusing a reset must still permit normal pressure demotion.
    sample(1800,190);assert profile()=='full auto';assert profile()=='medium auto'
    sample(1800,500);assert profile()=='medium auto'
    option('memprofile=auto\nmemreset='+'b'*32+'\n');assert profile()=='full auto'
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
    env.update(EXT=str(extension),D=str(t/'package'),V='0.1.15',X='test')
    package=t/'package/ext/tvtools';package.mkdir(parents=True)
    for name in ['manifest.json','worker-lab-0115.js','page.js','bridge.js','maintenance-lab.js','trust-lab.js','mutation-lab.js','lab-health-ui.js','lab-config.js','lab-home.html','home-worker.js','home-policy.js','lab-home.js','lab-home.css','bg.js','settings.js']:
        (extension/name).write_text('test');(package/name).write_text('test')
    for root in (extension,package):
        icons=root/'icons';icons.mkdir()
        (icons/'32.png').write_bytes(b'original icon')
    (flash/'ext/.version').write_text('0.1.15 test')
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='ready'
    (flash/'ext/.version').write_text('0.1.0 old')
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='refused'
    (flash/'ext/.version').write_text('0.1.15 test')
    (extension/'manifest.json').write_text('corrupt')
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='refused'
    (extension/'manifest.json').write_text('test')
    (extension/'mutation-lab.js').write_text('corrupt')
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='refused'
    (extension/'mutation-lab.js').write_text('test')
    (extension/'worker-lab-0115.js').unlink()
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='refused'
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi',EXT=str(lab/'overlay/ext/tvtools'))=='refused'
    assert shell("""lab_write_hw '{"hardware":false,"lowmem":true}'; cat "$EXT/hw.json" """)=='{"hardware":false,"lowmem":true}'
    # Unchanged snapshot must not rewrite flash; failure leaves the old file.
    hw=extension/'hw.json';os.utime(hw,ns=(10**9,10**9))
    shell("""lab_write_hw '{"hardware":false,"lowmem":true}'""");assert hw.stat().st_mtime_ns==10**9
    assert not list(extension.glob('.hw.lab.*'))
    assert '$EXTRA "$@"' not in run and '"$T/browser.flags"' not in run
    assert 'lab_write_hw "$HWJ" ||' in run
    # A same-version damaged code overlay is repaired via the real swap.
    # Staging corruption or a failed copy cannot publish partially valid code.
    swap=run[run.index('# KhronLive 0.3.0:'):run.index('\n\t# Free memory for TV Tools')]
    (t/'package/appinfo.json').write_text('{"version": "0.1.15"}')
    profile_marker=flash/'profile-marker';profile_marker.write_text('keep')
    (extension/'worker-lab-0115.js').write_text('test')
    fix=swap+'\n echo "$KL_EXT_REFRESH"'
    assert shell(fix)=='1'
    assert shell(fix)=='0'
    # Damage a UI asset while every JS file and the version marker agree.
    icon=extension/'icons/32.png'
    icon.write_bytes(b'corrupt')
    assert shell(fix)=='1' and icon.read_bytes()==b'original icon'
    icon.unlink()
    assert shell(fix)=='1' and icon.read_bytes()==b'original icon'
    def publish_bad_icon():
        shell('cp(){ command cp "$@" && echo bad > "$3/icons/32.png"; }\n'+fix)
    icon.write_bytes(b'previous installed bytes')
    try:
        publish_bad_icon()
        raise AssertionError('damaged staged icon published')
    except subprocess.CalledProcessError as e:assert e.returncode==78
    assert icon.read_bytes()==b'previous installed bytes' and profile_marker.read_text()=='keep'
    assert shell(fix)=='1' and shell(fix)=='0'
    (extension/'mutation-lab.js').write_text('corrupt')
    assert shell(fix)=='1'
    assert (extension/'mutation-lab.js').read_text()=='test' and profile_marker.read_text()=='keep'
    (extension/'mutation-lab.js').write_text('corrupt')
    try:
        # Simulate copied bytes corrupted before publication.
        shell('cp(){ command cp "$@" && echo bad > "$3/mutation-lab.js"; }\n'+fix)
        raise AssertionError('bad copy accepted')
    except subprocess.CalledProcessError as e:assert e.returncode==78
    assert (extension/'mutation-lab.js').read_text()=='corrupt' and profile_marker.read_text()=='keep'
    assert shell(fix)=='1'
    # A non-regular manifest or marker must never be read as state.
    (extension/'manifest.json').unlink();os.mkfifo(extension/'manifest.json')
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='refused'
    (extension/'manifest.json').unlink();(extension/'manifest.json').write_text('test')
    marker_version=flash/'ext/.version'
    marker_version.unlink();marker_version.mkdir()
    (extension/'mutation-lab.js').write_text('prior code')
    try:
        shell(fix)
        raise AssertionError('directory version marker accepted')
    except subprocess.CalledProcessError as e:assert e.returncode==78
    assert (extension/'mutation-lab.js').read_text()=='prior code'
    assert profile_marker.read_text()=='keep' and not list(marker_version.iterdir())
    marker_version.rmdir();marker_version.write_text('old marker')
    assert shell(fix)=='1'
    # Code symlink that happens to resolve to identical shipped bytes is not
    # a real isolated snapshot; replace with a verified ordinary copy.
    (extension/'mutation-lab.js').unlink()
    (extension/'mutation-lab.js').symlink_to(package/'mutation-lab.js')
    assert shell('if lab_require_extension; then echo ready; else echo refused; fi')=='refused'
    assert shell(fix)=='1' and not (extension/'mutation-lab.js').is_symlink()
    # Exercise the actual generated marker/watcher and heartbeat shell
    # rather than parsing a mock JSON string alone. Failed publication
    # retries hardware flags while the RAM marker remains available.
    watcher=run[run.index('\tif [ "$CN_NDL_API" = old ] && [ "$HW" = true ]; then'):run.index('\n\t# NSS ships')]
    marker=ram/'lab-decoder-failed'; state=ram/'hw.state'
    state.write_text('bad\n')
    pre='HW=true; CN_NDL_API=old; LOWMEM=true; FREE=90; LAB_MAINTENANCE=adaptive; LAB_PROFILE=medium; LAB_REASON=auto;\n'
    pre+='sleep(){ return 0; }; kill(){ return 0; }; count=0;\n'
    pre+='lab_write_hw(){ count=$((count+1)); echo "$count" > "$T/attempt"; [ "$count" -gt 1 ] || return 1; printf "%s" "$1" > "$T/published"; };\n'
    shell(pre+watcher+'\nwait')
    assert marker.exists() and (ram/'attempt').read_text().strip()=='2'
    published=json.loads((ram/'published').read_text())
    assert published==dict(labProfile="medium",labReason="auto",labDecoderWatch=False,labMaintenance='adaptive',hardware=False,h264=True,lowmem=True,freeMB=90)
    heartbeat=run[run.index('\tdecoderFailed=false;'):run.index('\n\t  done )',run.index('\tdecoderFailed=false;'))]
    emit='sampled=1000000; a=90; mt=1800; st=100; sf=50; cpu=null; gpu=enabled;\n'+heartbeat
    shell(emit);assert json.loads((ram/'mem.json').read_text())['decoderFailed'] is True
    marker.unlink();shell(emit);assert json.loads((ram/'mem.json').read_text())['decoderFailed'] is False
    # New startup page never overrides an explicit launch target or restored session.
    option('startpage=lite\nmaintenance=adaptive\n')
    cmd2='lab_maintenance; lab_start_page; printf "%s|%s" "$LAB_MAINTENANCE" "$URL"'
    home='chrome-extension://ikkplgnegbekkbamfelhaeahnaddgnma/home.html'
    arg={'TVT':'ikkplgnegbekkbamfelhaeahnaddgnma','RESTORE':'','URL':'','FULL':''}
    assert shell(cmd2,**arg)=='adaptive|'+home
    assert shell(cmd2,**{**arg,'URL':'https://example.test/'})=='adaptive|https://example.test/'
    for restore in ['1','4','6','unknown']:
        assert shell(cmd2,**{**arg,'RESTORE':restore})=='adaptive|'
    assert shell(cmd2,**{**arg,'RESTORE':'5'})=='adaptive|'+home
    option('startpage=lite\nstartpage=classic\nmaintenance=adaptive\nmaintenance=classic\n')
    assert shell(cmd2,**arg)=='classic|'
    option('startpage=classic\nmaintenance=classic\n')
    assert shell(cmd2,**arg)=='classic|'
    print('PASS: independent identity, no profile handover, frozen playback code; limited capability/manifest delta, preserved flags and guards, memory profile/retry/reset/input/rollback, native A/B feature gates')
