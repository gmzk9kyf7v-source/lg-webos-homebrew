"""Small, asserted delta from the frozen 1.5.5 overlay.
No change to the native engine, network permissions or healthy playback.
"""
import recovery_delta
import duration_delta
import range_delta
import media_diagnostic_delta as media

def change(s,old,new):
    assert s.count(old)==1, (old[:120],s.count(old))
    return s.replace(old,new,1)

def vod_delta(s):
    s=change(s,'MAX_FILE=131072','MAX_FILE=262144,AUTO_MAX_FILE=131072')
    s=change(s,'return {kind:"vod"};','return {kind:"vod",byteRanges:hasRanges};')
    s=change(s,'async function verify(src,external){','async function verify(src,external,automatic){\n    // Older automatic limit: long manifests are a deliberate manual-only trial.\n    // This is an extension recovery limit, not a native duration or size limit.\n    var fileLimit=automatic===true?AUTO_MAX_FILE:MAX_FILE,maxBytes=0,byteRanges=false;')
    s=change(s,'if(Number(r.headers.get("content-length"))>MAX_FILE||!r.body)fail("limit");','if(Number(r.headers.get("content-length"))>MAX_FILE||!r.body)fail("limit");\n      if(Number(r.headers.get("content-length"))>fileLimit)fail("manual-long");')
    s=change(s,'if(size>MAX_FILE||total>MAX_TOTAL)fail("limit");','if(size>MAX_FILE||total>MAX_TOTAL)fail("limit");\n          if(size>fileLimit)fail("manual-long");')
    s=change(s,'return classify(out+decoder.decode());','var info=classify(out+decoder.decode());\n        maxBytes=Math.max(maxBytes,size);byteRanges=byteRanges||info.byteRanges===true;\n        return info;')
    s=change(s,'return {ok:true};','return {ok:true,manifestCount:count,maxManifestBytes:maxBytes,totalManifestBytes:total,byteRanges:byteRanges};')
    s=change(s,'["cors","not-playlist","not-vod","protected","limit"]','["cors","not-playlist","not-vod","protected","limit","manual-long"]')
    return media.vod(range_delta.vod(duration_delta.vod(s)))

def auto_delta(s):
    return change(s,'KLVodRetry.verify(src,controller.signal)','KLVodRetry.verify(src,controller.signal,true)')

def bridge_delta(s):
    a='          var started=KLVodRetry.retry(video,candidate.src);'
    b='''          // Read-only diagnosis never sets crossorigin, reloads or calls play().
          // Return only bounded numeric/boolean evidence, never URLs or headers.
          if(msg.diagnoseOnly===true){
            reply({checked:true,manifestCount:verified.manifestCount,maxManifestBytes:verified.maxManifestBytes,totalManifestBytes:verified.totalManifestBytes,byteRanges:verified.byteRanges});return;
          }
'''+a
    return media.bridge(duration_delta.bridge(recovery_delta.bridge(change(s,a,b))))

def popup_delta(s):
    s=change(s,'Respaldo manual si el automático no actúa. Comprueba primero la lista HLS sin credenciales ni redirecciones. Solo reintenta un vídeo finalizado bajo demanda si la lista es accesible y no está cifrada. Si falla, recarga la página.','Las listas largas no se reintentan automáticamente. Diagnostica primero sin modificar el vídeo. No se comprueba el acceso a segmentos o claves. La prueba manual puede reiniciar un vídeo bajo demanda fallido; si falla, recarga la página.')
    return change(s,'      <button id="corsRetry">','      <button id="corsCheck">Diagnosticar HLS sin reintentar</button>\n      <button id="corsRetry">')

def diagnostic_delta(s):
    s=change(s,'var klCorsRetry=document.getElementById("corsRetry");','var klCorsRetry=document.getElementById("corsRetry");\nvar klCorsCheck=document.getElementById("corsCheck");')
    s=change(s,'  "auto-limit":"límite automático alcanzado; puedes comprobar manualmente"','  "manual-long":"lista superior a 128 KiB; diagnóstico o prueba manual solamente",\n  "auto-limit":"límite automático alcanzado; puedes comprobar manualmente"')
    s=change(s,'klCorsRetry.addEventListener("click",async function(){','async function klCorsAction(diagnoseOnly){')
    s=change(s,'out.textContent="Comprobando listas HLS con CORS normal (hasta 6 s)…";','out.textContent="Comprobando listas HLS con CORS normal (hasta 6 s)…";')
    s=change(s,'ticket:pending.ticket},{frameId:0}),' ,'ticket:pending.ticket,...(diagnoseOnly?{diagnoseOnly:true}:{})},{frameId:0}),')
    s=change(s,'    out.textContent=r&&r.started?', '''    if(diagnoseOnly){
      var valid=r&&r.checked===true&&Number.isInteger(r.manifestCount)&&r.manifestCount>=1&&r.manifestCount<=8&&
        Number.isInteger(r.maxManifestBytes)&&r.maxManifestBytes>0&&r.maxManifestBytes<=262144&&
        Number.isInteger(r.totalManifestBytes)&&r.totalManifestBytes>=r.maxManifestBytes&&r.totalManifestBytes<=524288&&typeof r.byteRanges==="boolean";
      out.textContent=valid?"Listas VOD accesibles con CORS: "+r.manifestCount+" · Mayor: "+r.maxManifestBytes+" bytes · Total: "+r.totalManifestBytes+" bytes · Rangos declarados: "+(r.byteRanges?"sí":"no detectados")+". No se han leído segmentos ni modificado el vídeo. No confirma que se pueda reproducir.":"Diagnóstico no confirmado: "+klCorsReason(r&&r.reason)+".";
      return;
    }
    out.textContent=r&&r.started?''')
    s=change(s,'  finally{stats.disabled=false;stats.focus();}\n});','  finally{stats.disabled=false;stats.focus();}\n}\nklCorsRetry.addEventListener("click",()=>klCorsAction(false));\nif(klCorsCheck)klCorsCheck.addEventListener("click",()=>klCorsAction(true));')
    return media.diagnostics(range_delta.diagnostics(duration_delta.diagnostics(recovery_delta.diagnostics(s))))

DELTAS={'page.js':media.page,'vod-retry.js':vod_delta,'auto-vod.js':auto_delta,'bridge.js':bridge_delta,'popup.html':popup_delta,'diagnostics.js':diagnostic_delta}
