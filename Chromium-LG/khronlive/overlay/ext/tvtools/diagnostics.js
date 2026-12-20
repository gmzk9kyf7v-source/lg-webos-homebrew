"use strict";
document.getElementById("stats").addEventListener("click", async function () {
  var out = document.getElementById("statsout");
  var btn = this, hadFocus=document.activeElement===btn;
  btn.disabled = true;
  out.textContent = "Comprobando…";
  try {
    var tabs = await chrome.tabs.query({active:true,currentWindow:true});
    var mm = await fetch(chrome.runtime.getURL("mem.json"),{cache:"no-store"}).then(r=>r.json()).catch(()=>null);
    var mem = mm && typeof mm.availMB === "number" ? "Memoria disponible: "+mm.availMB+" MB. " : "Memoria no disponible. ";
    var mmParsed=readLiveMemory(mm);
    if(mmParsed.swapUsedMB!==null)mem+="Swap ocupada: "+mmParsed.swapUsedMB+" / "+mmParsed.swapTotalMB+" MB. ";
    var v = tabs.length ? await chrome.tabs.sendMessage(tabs[0].id,{type:"khronlive-stats"},{frameId:0}).catch(()=>null) : null;
    var state = "Estado no confirmado";
    if (v && v.paused) state="En pausa";
    else if (v && v.position!==null) {
      await new Promise(function(resolve){setTimeout(resolve,1500);});
      var n = await chrome.tabs.sendMessage(tabs[0].id,{type:"khronlive-stats"},{frameId:0}).catch(()=>null);
      if (n && n.position!==null && n.videoId===v.videoId && n.width===v.width && n.height===v.height) {
        state = n.paused ? "En pausa" : n.position > v.position+0.1 ? "Avanza" : "Sin avance en la muestra (1,5 s); no confirma bloqueo";
        v=n;
      }
    }
    var error=v&&({1:"reproducción abortada",2:"error de red",3:"error de decodificación",4:"fuente o formato no admitido"}[v.errorCode]);
    var detail=v?" · Estado de carga: "+(v.ready??"sin dato")+" · Estado de red: "+(v.networkState??"sin dato")+(error?" · Error HTML5 "+v.errorCode+": "+error:"")+(v.rangeOriginError===true?" · Chromium informa de una incompatibilidad de rango/origen HLS.":""):"";
    out.textContent = mem + (!v ? "No se detecta vídeo accesible en esta pestaña." :
      (v.width+" × "+v.height+" · "+state+
      " · Búfer: "+v.buffer+" s"+(v.total===null?"":" · Fotogramas perdidos: "+v.dropped+" / "+v.total)+detail));
  } catch(e) { out.textContent = "Diagnóstico no disponible en esta página."; }
  finally { btn.disabled=false; if(hadFocus&&(document.activeElement===btn||!document.activeElement||document.activeElement===document.body||document.activeElement===document.documentElement))btn.focus(); }
});
