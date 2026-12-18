"use strict";
document.getElementById("stats").addEventListener("click", async function () {
  var out = document.getElementById("statsout");
  var btn = this;
  btn.disabled = true;
  out.textContent = "Comprobando…";
  try {
    var tabs = await chrome.tabs.query({active:true,currentWindow:true});
    var mm = await fetch(chrome.runtime.getURL("mem.json"),{cache:"no-store"}).then(r=>r.json()).catch(()=>null);
    var mem = mm && typeof mm.availMB === "number" ? "Memoria disponible: "+mm.availMB+" MB. " : "Memoria no disponible. ";
    var v = tabs.length ? await chrome.tabs.sendMessage(tabs[0].id,{type:"khronlive-stats"},{frameId:0}).catch(()=>null) : null;
    out.textContent = mem + (!v ? "No se detecta vídeo accesible en esta pestaña." :
      (v.width+" × "+v.height+" · "+(v.paused?"En pausa":v.ready>=3?"Reproducción":"Cargando")+
      " · Búfer: "+v.buffer+" s"+(v.total===null?"":" · Fotogramas perdidos: "+v.dropped+" / "+v.total)));
  } catch(e) { out.textContent = "Diagnóstico no disponible en esta página."; }
  finally { btn.disabled=false; }
});
