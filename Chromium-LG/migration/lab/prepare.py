#!/usr/bin/env python3
"""Stage LAB without altering a single file of the inherited stable tree."""
import argparse, json, shutil
from safety import harden
from options_lab import options_delta
from vod_delta import DELTAS
import memory_delta
import recovery_delta
from pathlib import Path
HERE=Path(__file__).resolve().parent
LAB='com.local.khronlive.lab'
VERSION='0.1.16'
SHA='8f88f62812f9b6793bdc79c212d65fbb89d7c3cfe21489b1f222287c36510e87'
def change(s,old,new):
    assert s.count(old)==1, f'Unexpected stable baseline: {old[:120]} ({s.count(old)})'
    return s.replace(old,new,1)
def prepare(base,dest):
    assert base.resolve()!=dest.resolve() and base.resolve() not in dest.resolve().parents
    assert not dest.exists(), 'Refusing to overwrite an existing staging folder'
    shutil.copytree(base,dest,ignore=shutil.ignore_patterns('dist','__pycache__','*.ipk'))
    # Black LAB artwork is versioned independently from the blue stable files.
    for name in ('icon.png','largeIcon.png','splash.png'):
        shutil.copyfile(HERE/'branding'/('browser-'+name),dest/'overlay'/name)
    for name in ('icon.png','largeIcon.png'):
        shutil.copyfile(HERE/'branding'/('launcher-'+name),dest/'launcher'/name)
    run=dest/'overlay/bin/run.sh';s=run.read_text()
    s=change(s,'ID=$(basename "$D")','ID=$(basename "$D")\n[ "$ID" = "'+LAB+'" ] || exit 78\n. "$D/bin/lab-options.sh" || exit 78')
    start=s.index('# New app id (0.0.67)')
    end=s.index('\nif [ -x "$B/chrome" ]; then',start)
    s=s[:start]+'# LAB: never import or export any other application profile.\nMOVED_URL=\n'+s[end:]
    s=change(s,'# one-time move of a profile made by older versions in /tmp','''# Freeze experimental options once per startup, matching cnrun's 255-byte limit.
lab_load_options
lab_boot_options
# Unique current-start filename; publish only a completed successful reply.
rm -f "$T"/hdr.reply.*
LAB_HDR_REPLY="$T/hdr.reply.$$"
if [ "$(lab_option hdr 'on\\|off')" = on ] && [ "${CN_MEDIA_HDR:-}" = 1 ] && [ "${CN_NDL_API:-}" = new ]; then
    ( if sleep 3 | luna-send-pub -n 1 -w 2500 luna://com.webos.service.config/getConfigs \
        '{"configNames":["tv.model.supportHDR"]}' > "$LAB_HDR_REPLY.pending" 2>&1; then
          mv -f "$LAB_HDR_REPLY.pending" "$LAB_HDR_REPLY"
      else
          rm -f "$LAB_HDR_REPLY.pending"
      fi ) </dev/null >/dev/null 2>&1 &
fi
# one-time move of a profile made by older versions in /tmp''')
    # Transactional RAM-to-flash transfer. On failure, stop before Chromium
    # sees a half-copied destination and preserve the original RAM directory.
    s=change(s,'[ "$S" != "$T" ] && [ -d "$T/profile/Default" ] && [ ! -d "$S/profile/Default" ] && cp -a "$T/profile/." "$S/profile/" && rm -rf "$T/profile"',
        'lab_move_ram_profile || { echo "LAB: profile move failed; source/staging data preserved" > "$T/start-check.log"; exit 78; }')
    # Preserve the packaged flags, never allow a temporary flag or caller to
    # redirect the independent LAB profile or load arbitrary extensions.
    s=change(s,'"$D/browser.flags" "$T/browser.flags"','"$D/browser.flags"')
    s=change(s,'$EXTRA "$@" ${URL:+"$URL"}','$EXTRA ${URL:+"$URL"}')
    s=change(s,'\t[ -n "$URL" ] || URL=$MOVED_URL','''	# A single direct URL is also accepted; never forward caller flags.
	if [ -z "$URL" ]; then
		case "$1" in http://*|https://*) URL=$1 ;; esac
	fi
	[ -n "$URL" ] || URL=$MOVED_URL''')
    # Reuse the stable transactional copy, but validate a same-version copy
    # and its staging contents. A corrupt staged copy cannot replace the old one.
    s=change(s,'EXT=$S/ext/tvtools', 'EXT=$S/ext/tvtools\n\tlab_select_manifest\n\t[ ! -L "$S/ext" ] && [ ! -L "$EXT" ] || { echo "LAB: unsafe extension path" > "$T/start-check.log"; exit 78; }')
    s=change(s,'if [ "$(cat "$S/ext/.version" 2>/dev/null)" != "$V $X" ] || [ ! -f "$EXT/manifest.json" ]; then','if ! lab_require_extension; then')
    s=change(s,'cp -r "$D/ext/tvtools" "$NEWEXT" && [ -f "$NEWEXT/manifest.json" ]','cp -r "$D/ext/tvtools" "$NEWEXT" && lab_stage_manifest "$NEWEXT" && lab_extension_matches "$NEWEXT"')
    s=change(s,'\t\t\t\t\techo "$V $X" > "$S/ext/.version"\n\t\t\t\t\tKL_EXT_REFRESH=1\n\t\t\t\t\trm -rf "$OLDEXT"','\t\t\t\t\tif lab_atomic_text "$S/ext/.version" "$V $X"; then\n\t\t\t\t\t\tKL_EXT_REFRESH=1\n\t\t\t\t\t\trm -rf "$OLDEXT"\n\t\t\t\t\telse\n\t\t\t\t\t\trm -rf "$EXT"\n\t\t\t\t\t\t[ ! -d "$OLDEXT" ] || mv "$OLDEXT" "$EXT"\n\t\t\t\t\tfi')
    s=change(s,'\t\t[ -f "$EXT/manifest.json" ] || EXT=$D/ext/tvtools\n\tfi', '''		[ -f "$EXT/manifest.json" ] || EXT=$D/ext/tvtools
		if ! lab_require_extension; then
			echo "LAB: extension copy failed; profile preserved" > "$T/start-check.log"
			exit 78
		fi
	fi''')
    s=change(s,'rm -f "$T/mem.json" "$T/mem.json.tmp"','rm -f "$T/mem.json" "$T/mem.json.tmp" "$T/lab-decoder-failed" || exit 78')
    s=change(s,'echo "{\\"sampledAt\\": ${sampled}', 'decoderFailed=false; [ ! -f "$T/lab-decoder-failed" ] || decoderFailed=true\n\techo "{\\"decoderFailed\\": $decoderFailed, \\"sampledAt\\": ${sampled}')
    s=change(s,'ln -sf "$T/mem.json" "$EXT/mem.json" 2>/dev/null',
        'lab_link_sample "$T/mem.json" "$EXT/mem.json" 2>/dev/null || { echo "LAB: memory sample link failed" > "$T/start-check.log"; exit 78; }')
    s=change(s,'echo "{\\\"keepScreenOn\\\": $KEEP}" > "$T/keepscreen.json"', 'lab_atomic_text "$T/keepscreen.json" "{\\\"keepScreenOn\\\": $KEEP}" || { echo "LAB: screen state publication failed" > "$T/start-check.log"; exit 78; }')
    s=change(s,'ln -sf "$T/keepscreen.json" "$EXT/keepscreen.json" 2>/dev/null', 'lab_link_sample "$T/keepscreen.json" "$EXT/keepscreen.json" 2>/dev/null || { echo "LAB: screen sample link failed" > "$T/start-check.log"; exit 78; }')
    s=change(s,'[ "$(cat "$EXT/hw.json" 2>/dev/null)" = "$HWJ" ] || echo "$HWJ" > "$EXT/hw.json" 2>/dev/null',
        'lab_write_hw "$HWJ" || { echo "LAB: unable to publish hardware flags" > "$T/start-check.log"; exit 78; }')
    s=change(s,'''echo '{"hardware": false, "h264": true}' > "$EXT/hw.json"''',
        '''lab_write_hw "{\\"hardware\\": false, \\"h264\\": true, \\"lowmem\\": $LOWMEM, \\"freeMB\\": $FREE}"''')
    s=change(s,'\t# Locale pack matches', '''\t# LAB: retain the existing Lite and page-policy semantics by default.
\tlab_profile /proc/meminfo
\tif [ "$LAB_PROFILE" = saver ] && [ "$LITE_SET" = auto ]; then
\t\tLOWMEM=true; JS_LITE=" --lite-mode"
\tfi
\tprintf 'profile=%s\\nreason=%s\\n' "$LAB_PROFILE" "$LAB_REASON" > "$T/lab-profile.txt"
\tunset CN_LOADER_RETRY
\t# Locale pack matches''')
    s=change(s,'\tHWJ="{\\"hardware\\"','\tlab_maintenance\n\tHWJ="{\\"labMaintenance\\": \\"$LAB_MAINTENANCE\\", \\"hardware\\"')
    s=change(s,'lab_write_hw "{\\"hardware\\": false','lab_write_hw "{\\"labMaintenance\\": \\"$LAB_MAINTENANCE\\", \\"hardware\\": false')
    s=change(s,'\t# NetworkTimeServiceQuerying off:', '\tlab_native_options\n\tlab_start_page\n\t# NetworkTimeServiceQuerying off:')
    s=change(s,'--load-extension="$EXT" \\', '--load-extension="$EXT" $LAB_STORAGE \\')
    s=change(s,'AimEnabled,AllowAiModeMatches,OmniboxMiaZPS$OMNI_OFF', 'AimEnabled,AllowAiModeMatches,OmniboxMiaZPS$LAB_NTP_OFF$OMNI_OFF')
    # Native watcher advertises a fresh one-way failure using the same RAM
    # sample; writes to hw.json are retried only after native failure.
    s=change(s,'\tlab_maintenance\n\tHWJ=', '\tlab_maintenance\n\tLAB_DECODER_WATCH=false; [ "$CN_NDL_API" != old ] || [ "$HW" != true ] || LAB_DECODER_WATCH=true\n\tHWJ=')
    s=change(s,'HWJ="{\\"labMaintenance\\":', 'HWJ="{\\"labDecoderWatch\\": $LAB_DECODER_WATCH, \\"labMaintenance\\":')
    s=change(s,'grep -q \'^bad\' "$T/hw.state" 2>/dev/null && { lab_write_hw "{\\"labMaintenance\\": \\"$LAB_MAINTENANCE\\", \\"hardware\\": false, \\"h264\\": true, \\"lowmem\\": $LOWMEM, \\"freeMB\\": $FREE}"; exit 0; }',
      '''if grep -q '^bad' "$T/hw.state" 2>/dev/null || [ -f "$T/lab-decoder-failed" ]; then
              : > "$T/lab-decoder-failed" 2>/dev/null || :
              if lab_write_hw "{\\"labDecoderWatch\\": false, \\"labMaintenance\\": \\"$LAB_MAINTENANCE\\", \\"hardware\\": false, \\"h264\\": true, \\"lowmem\\": $LOWMEM, \\"freeMB\\": $FREE}"; then exit 0; fi
            fi''')
    # Do not let comments, partial matches, conflicting entries or a
    # changing file accidentally disable the inherited memory guard.
    for old,new,count in [
        ("! grep -q 'guard=off' \"$T/media.opts\" 2>/dev/null",'[ "$LAB_GUARD" != off ]',1),
        ("grep -q 'webgpu=on' \"$T/media.opts\" 2>/dev/null",'[ "$LAB_WEBGPU" = on ]',1),
        ("grep -q 'omnibox=lite' \"$T/media.opts\" 2>/dev/null",'[ "$LAB_OMNI" = lite ]',1),
        ("grep -q 'js=lite' \"$T/media.opts\" 2>/dev/null",'[ "$LAB_JS" = lite ]',2),
        ("grep -q 'js=full' \"$T/media.opts\" 2>/dev/null",'[ "$LAB_JS" = full ]',2),
        ("grep -q '^language=en-US$' \"$T/media.opts\" 2>/dev/null",'[ "$LAB_LANG" = en-US ]',1),
        ("grep -q 'mempressure=off' \"$T/media.opts\" 2>/dev/null",'[ "$LAB_PRESSURE" = off ]',1)
    ]:
        assert s.count(old)==count,(old,s.count(old))
        s=s.replace(old,new)
    assert s.count(r'\"labMaintenance\":')==2
    s=s.replace(r'\"labMaintenance\":',r'\"labProfile\": \"$LAB_PROFILE\", \"labReason\": \"$LAB_REASON\", \"labMaintenance\":')
    run.write_text(s)
    shutil.copyfile(HERE/'lab-options.sh',dest/'overlay/bin/lab-options.sh')
    ext=dest/'overlay/ext/tvtools'
    bg=ext/'bg.js';s=bg.read_text()
    a=s.index('fetch(chrome.runtime.getURL("hw.json"))')
    b=s.index('// USER AGENT',a)
    s=s[:a]+(HERE/'hardware-loader.js').read_text()+'\n'+s[b:]
    s=change(s,'importScripts("settings.js", "memory.js", "backup.js");','importScripts("settings.js", "memory.js", "backup.js", "maintenance-lab.js", "trust-lab.js", "mutation-lab.js", "home-policy.js", "home-worker.js");')
    a=s.index('var klAlarmPending=false');b=s.index('// Same-tab frame requests',a)
    s=s[:a]+(HERE/'alarm-lab.js').read_text()+'\n'+s[b:]
    s=change(s,'var stored=await chrome.storage.session.get(keys);','var stored=await klReadOnly(()=>chrome.storage.session.get(keys));')
    s=change(s,'var tabs=await chrome.tabs.query({});','var tabs=await klReadOnly(()=>chrome.tabs.query({}));')
    # Bound reads; safety.harden separately wraps mutating calls while retaining
    # the gate until settlement, plus a session journal for uncertain discards.
    a=s.index('async function tryDiscard(');b=s.index('async function safeDiscard(',a)
    s=s[:a]+s[a:b].replace('await chrome.tabs.get(id)','await klReadOnly(()=>chrome.tabs.get(id))')+s[b:]
    a=s.index('async function klAuthorizeRecovery(');b=s.index('// Recovery messages only',a)
    s=s[:a]+s[a:b].replace('await chrome.tabs.get(tabId)','await klReadOnly(()=>chrome.tabs.get(tabId))').replace('await chrome.windows.get(tab.windowId)','await klReadOnly(()=>chrome.windows.get(tab.windowId))')+s[b:]
    s=change(s,'var old=await chrome.storage.local.get(Object.keys(values));','var old=await klReadOnly(()=>chrome.storage.local.get(Object.keys(values)));')
    bg.write_text(harden(s))
    settings=ext/'settings.js';s=settings.read_text()
    s=change(s,'hardware:r.hardware!==false','hardware:r.hardware===true&&typeof r.hwH264==="boolean"')
    settings.write_text(memory_delta.settings(s))
    ui=ext/'ui.js';ui.write_text(memory_delta.ui(ui.read_text()))
    for name,delta in DELTAS.items():
        f=ext/name;f.write_text(delta(f.read_text()))
    vt=dest/'tests/vod-130.js';t=vt.read_text();assert t.count('132000')==2;t=t.replace('132000','262145')
    t=change(t,'function attempt(ticket,sender=popup){','function attempt(ticket,sender=popup,diagnoseOnly=false){')
    t=change(t,'{type:"khronlive-vod-cors",ticket},sender','{type:"khronlive-vod-cors",ticket,diagnoseOnly},sender')
    anchor='// Background probes: no frame quality, buffer, source, CORS or network reads.'
    t=change(t,anchor,(HERE/'vod-diagnostic-fragment.js').read_text()+(HERE/'media-diagnostic-test-fragment.js').read_text()+anchor)
    vt.write_text(t)
    shutil.copyfile(HERE/'vod-long.js',dest/'tests/vod-long.js')
    shutil.copyfile(HERE/'vod-diagnostic.js',dest/'tests/vod-diagnostic.js')
    auto=dest/'tests/auto-vod-140.js';anchor='  // The next film in the same element can be recovered independently.'
    auto.write_text(recovery_delta.test_env(change(auto.read_text(),anchor,(HERE/'long-auto-fragment.js').read_text()+(HERE/'recovery-fragment.js').read_text()+anchor)))
    manifest=ext/'manifest.json';m=json.loads(manifest.read_text())
    m['version']='3.9.20';m['background']['service_worker']='worker-lab-0116.js'
    manifest.write_text(json.dumps(m,indent=2,ensure_ascii=True)+'\n')
    # 0081 recognizes the exact path home.html. Keep the older link usable.
    shutil.copyfile(HERE/'lab-home.html',ext/'home.html')
    alt={**m,
         'optional_permissions':['topSites','favicon','search']}
    (dest/'overlay/bin/lab-newtab.json').write_text(json.dumps(alt,indent=2,ensure_ascii=True)+'\n')
    (ext/'worker-lab-0116.js').write_text('"use strict";\nimportScripts("bg.js");\n')
    for name in ('maintenance-lab.js','trust-lab.js','mutation-lab.js','lab-health-ui.js','lab-config.js','home-policy.js','home-worker.js','lab-home.html','lab-home.css','lab-home.js'):
        shutil.copyfile(HERE/name,ext/name)
    options=ext/'options.html';s=options.read_text()
    s=change(s,'    <div id="groups"></div>','    <div id="groups"></div>\n    <section class="card"><a href="lab-home.html" target="_blank" rel="noopener">Abrir inicio ligero LAB</a></section>')
    s=change(s,'    <section class="card"><a href="lab-home.html" target="_blank" rel="noopener">Abrir inicio ligero LAB</a></section>','    <section class="card"><a href="lab-home.html" target="_blank" rel="noopener">Abrir inicio ligero LAB</a></section>\n    <section class="card">\n      <h2>Estado del mantenimiento LAB</h2>\n      <button id="labHealthCheck">Comprobar estado</button>\n      <div id="labHealthStatus" class="help" role="status"></div>\n    </section>')
    s=change(s,'  <script src="backup-ui.js"></script>','  <script src="backup-ui.js"></script>\n  <script src="lab-health-ui.js"></script>')
    s=change(s,'    <div id="groups"></div>','    <div id="groups"></div>\n    <section class="card">\n      <h2>Preparar un experimento LAB</h2>\n      <p class="help">Elige una sola novedad para compararla con la base. No se aplica automáticamente.</p>\n      <label for="labExperimentChoice" class="label">Experimento</label>\n      <select id="labExperimentChoice"></select>\n      <p id="labExperimentNote" class="help" role="status"></p>\n      <label for="labExperimentText" class="label">Contenido de media.opts</label>\n      <textarea id="labExperimentText" rows="2" readonly spellcheck="false"></textarea>\n      <button id="labExperimentDownload" type="button">Preparar archivo media.opts</button>\n      <p class="help">Con LAB cerrado, guarda una copia del archivo anterior y coloca el nuevo archivo mediante tu herramienta de desarrollo en /tmp/com.local.khronlive.lab/media.opts. Reinicia LAB. Para volver a la configuración anterior, restaura esa copia. El archivo temporal puede perderse al reiniciar el televisor. No utilices la carpeta de la versión estable.</p>\n    </section>')
    s=change(s,'  <script src="lab-health-ui.js"></script>','  <script src="lab-health-ui.js"></script>\n  <script src="lab-config.js"></script>')
    options.write_text(s)
    options_js=ext/"options.js";options_js.write_text(options_delta(options_js.read_text()))
    # Only update the exact version assertion; the historic tests keep all
    # behavioral assertions and no relaxation of the playback coverage.
    test=dest/'tests/refinement-150.py'
    st=change(test.read_text(),"m['version']=='3.9.5'","m['version']=='3.9.20'")
    # Test extraction anchor changes only; guard body/behavior assertions stay.
    st=change(st,'if ! grep -q \'guard=off\'','if [ \\"$LAB_GUARD\\" != off ]')
    test.write_text(st)
    # The frozen 1.5.3 comparison remains unchanged. LAB's newer safety
    # requirement is stronger: a superseded write must not begin at all.
    perf=dest/'tests/performance-154.js';ps=perf.read_text()
    ps=change(ps,'assert.equal(native[0],true);assert.equal(native.at(-1),false);','if(root===roots[0]){assert.equal(native[0],true);assert.equal(native.at(-1),false);}else assert.deepEqual(native,[]);')
    ps=change(ps,'{checks:2,nativeActions:2}', '{checks:2,nativeActions:0}')
    perf.write_text(ps)
    reg=dest/'tests/regression-153.js';rs=reg.read_text()
    line=' assert.equal((await change({kind:"set",key:"maxBitrate",value:3},{...sender,tab:{id:5}})).ok,false);'
    rs=change(rs,line,line+'\n assert.equal((await change({kind:"set",key:"maxBitrate",value:3},{...sender,tab:{id:5},frameId:0})).ok,true);\n assert.equal(stored.settings.maxBitrate,3);\n assert.equal((await change({kind:"set",key:"maxBitrate",value:5},{...sender,tab:{id:5},frameId:1})).ok,false);')
    reg.write_text(rs)
    r=dest/'repack.py';s=r.read_text()
    for old,new in [
        ("NEW='com.local.khronlive'",f"NEW='{LAB}'"),
        ("VERSION='1.5.5'",f"VERSION='{VERSION}'"),
        ("SHA='613dced7405d2719acff841bb31634a1786f222d021b51f77d2fb085089b66a7'",f"SHA='{SHA}'"),
        ("assert digest(a.original.read_bytes())==SHA", "assert a.original.stat().st_size==118280444 and digest(a.original.read_bytes())==SHA"),
        ("title='Epic Live'", "title='Epic Live LAB'"),
        ("iconColor='#1764D9'", "iconColor='#000000'"),
        ("appinfo['title']=='Epic Live'", "appinfo['title']=='Epic Live LAB'"),
        ("Version: 1.1.26", "Version: 1.1.39"),
        ("upstreamVersion='1.1.26'", "upstreamVersion='1.1.39'"),
        ("{APP+'browser/locales/es.pak'}", "{APP+'browser/locales/es.pak',APP+'bin/lab-options.sh',APP+'bin/lab-newtab.json',APP+'ext/tvtools/home.html',APP+'ext/tvtools/worker-lab-0116.js',APP+'ext/tvtools/maintenance-lab.js',APP+'ext/tvtools/trust-lab.js',APP+'ext/tvtools/mutation-lab.js',APP+'ext/tvtools/lab-health-ui.js',APP+'ext/tvtools/lab-config.js',APP+'ext/tvtools/home-policy.js',APP+'ext/tvtools/home-worker.js',APP+'ext/tvtools/lab-home.html',APP+'ext/tvtools/lab-home.css',APP+'ext/tvtools/lab-home.js'}"),
        ("b=s.encode()\n        return m,b","assert 'Package: '+NEW+'\\n' in s and 'Version: '+VERSION+'\\n' in s and 'Architecture: arm\\n' in s,s\n            b=s.encode()\n        return m,b"),
    ]:
        if old=="title='Epic Live'":
            assert s.count(old)==2;s=s.replace(old,new)
        else:s=change(s,old,new)
    # Discard unused upstream extension files, not its native browser files.
    # This prevents 1.1.39's original worker/home scripts from coexisting
    # with our complete, audited extension overlay. Preserve its directories.
    s=change(s,'            m,b=transform(m,b)\n            if b is not None:', '            m,b=transform(m,b)\n            if m is None:continue\n            if b is not None:')
    s=change(s,'        if b is not None:\n            if m.name==APP+', '''        if b is not None:
            if m.name.startswith(APP+'ext/tvtools/') and m.name[len(APP):] not in overlay and not any(k in m.name.rsplit('/',1)[-1].lower() for k in ('license','copying','notice')):
                return None,None
            if m.name==APP+''')
    r.write_text(s)
    # The optional companion is only a local A/B launcher; no stable catalog reads.
    la=dest/'launcher';info=json.loads((la/'appinfo.json').read_text())
    info.update(id='com.local.epicplus.tv.lab',version=VERSION,title='Epic+ TV LAB')
    info.pop('appDescription',None)
    (la/'appinfo.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n')
    js=la/'app.js';s=js.read_text()
    s=change(s,"browser='com.local.khronlive'",f"browser='{LAB}'")
    a=s.index("const version='0.6.4'");b=s.index('\n',a)
    s=s[:a]+f"const version='{VERSION}';"+s[b:]
    a=s.index('function query(');b=s.index('function show(',a)
    s=s[:a]+s[b:]
    a=s.index("  let checks=0;");b=s.index(" }else if(id==='diag'){",a)
    s=s[:a]+'''  out.textContent='LAB: catálogo estable no consultado.';
 }else if(id==='update'){
  node('p','Versión experimental '+version+'. En Homebrew Channel, abre las fichas de Epic Live LAB y Epic+ TV LAB para comprobar si hay actualizaciones.');
'''+s[b:]
    s=s.replace("Epic+ TV (web) '+version","Epic+ TV LAB '+version")
    s=change(s,'acceptedHandoff=false;\nfunction read','acceptedHandoff=false,launchTried=false;\nfunction read')
    s=change(s,"bridge.call('luna://com.webos.applicationManager/launch'", "launchTried=true;\n  bridge.call('luna://com.webos.applicationManager/launch'")
    s=change(s,'const leftForBrowser=pending||acceptedHandoff;\n  acceptedHandoff=false;', 'const leftForBrowser=pending||acceptedHandoff||launchTried;\n  acceptedHandoff=false;launchTried=false;')
    s=change(s,'if(document.hidden){\n  clearTimeout(minute);','if(document.hidden){\n  if(returning)return; // duplicate hidden events cannot rearm startup\n  clearTimeout(minute);')
    s=change(s,'acceptedHandoff=false;needsStart=true;foreground();','acceptedHandoff=false;launchTried=false;needsStart=true;foreground();')
    s=change(s,'Para comprobar el vídeo y la memoria, abre Epic Live Tools dentro del navegador.','Si hay pantalla negra, abre Epic Live Tools y selecciona Comprobar vídeo ahora. Si aparece Diagnosticar HLS, úsalo sin reintentar. No es necesario detener la película.')
    js.write_text(s)
    html=la/'index.html';s=html.read_text().replace('Epic+ TV (web)','Epic+ TV LAB').replace('Epic+ TV</','Epic+ TV LAB</').replace('<span>0.6.4</span>','<span>'+VERSION+'</span>');html.write_text(s)
    test=la/'launcher.test.js';s=test.read_text()
    a=s.index("const catalog=");b=s.index("const storage=",a)
    s=s[:a]+s[b:]
    # XHR must never be reached. Throw if LAB attempts a stable lookup.
    # Inspect harness separately: the mock is not used by the adapted assertions.
    s=s.replace("com.local.khronlive","com.local.khronlive.lab").replace("<span>0.6.4</span>","<span>"+VERSION+"</span>")
    a=s.index("h.key(403);h.els.net.onclick();");b=s.index("h=boot();delete h.ctx.window.PalmServiceBridge",a)
    s=s[:a]+"""h.key(403);h.els.net.onclick();assert.match(h.els.panel.children[1].textContent,/catálogo estable no consultado/);h.btn(0);assert.equal(h.calls[0].body.params.target,'https://fast.com/es/');assert.equal(h.calls[0].body.id,'com.local.khronlive.lab');
visible(h,false);assert.equal(h.timers.size,0);
h=boot();h.ctx.XMLHttpRequest=class{constructor(){throw Error('LAB network forbidden')}};h.els.update.onclick();assert.equal(h.els.panel.children[1].textContent,'Versión experimental """+VERSION+""". En Homebrew Channel, abre las fichas de Epic Live LAB y Epic+ TV LAB para comprobar si hay actualizaciones.');
"""+s[b:]
    a=s.index("h=boot();h.els.update.onclick();assert.match(h.els.panel.children[1].textContent,/versión instalada");b=s.index("\n",a)
    s=s[:a]+s[b:]
    s=change(s,"storage.clear();h=boot();h.key(405);h.btn(0);", """// A native launch may take effect after timeout; don't reopen on return.
storage.set('start51',JSON.stringify({mode:2,delay:5,full:true}));
h=boot();h.tick(2000);h.tick(10000);h.calls[0].reply('{"returnValue":true}');
visible(h,false);visible(h,false);visible(h,true);h.tick(22000);assert.equal(h.calls.length,1,"late handoff must not arm a second launch");
h.events.webOSRelaunch();h.tick(2000);assert.equal(h.calls.length,2);
h=boot();h.tick(2000);h.calls[0].reply('{"returnValue":false}');visible(h,false);visible(h,true);h.tick(22000);assert.equal(h.calls.length,1);h.els.open.onclick();assert.equal(h.calls.length,2);
storage.clear();h=boot();h.key(405);h.btn(0);""")
    test.write_text(s)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('base',type=Path);p.add_argument('dest',type=Path);a=p.parse_args()
    prepare(a.base,a.dest)
