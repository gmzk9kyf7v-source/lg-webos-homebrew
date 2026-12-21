"use strict";
// Do not lock the popup if RAM fetch, tabs API or a renderer stops responding.
function klDiagnosticDeadline(work,ms,onTimeout){
  var timer;
  return Promise.race([Promise.resolve().then(work),new Promise((_,reject)=>{
    timer=setTimeout(()=>{if(onTimeout)try{onTimeout();}catch(e){}reject(Error("timeout"));},ms);
  })]).finally(()=>clearTimeout(timer));
}
function klDiagnosticMemory(){
  var ctrl=typeof AbortController==="function"?new AbortController():null;
  return klDiagnosticDeadline(()=>fetch(chrome.runtime.getURL("mem.json"),{cache:"no-store",...(ctrl?{signal:ctrl.signal}:{})}).then(r=>r.json()),1500,()=>{if(ctrl)ctrl.abort();}).catch(()=>null);
}
var klCorsPending=null;
var klCorsTrial=document.getElementById("corsTrial");
var klCorsRetry=document.getElementById("corsRetry");
var klCorsReasons={
  "inaccessible":"vídeo no accesible", "playing":"vídeo activo o en reproducción",
  "protected":"fuente protegida o cifrada", "existing-cors":"el vídeo ya solicita CORS",
  "tried":"ya se realizó un reintento; recarga para restaurar el estado inicial",
  "no-error":"no hay error HTML5 admitido", "live":"directo detectado", "duration":"duración no confirmada",
  "position":"el vídeo ya había avanzado", "ambiguous":"varias fuentes o vídeos posibles",
  "no-source":"no se identifica una fuente declarada", "source-changed":"la fuente cambió",
  "not-hls":"no se identifica una lista HLS directa .m3u8", "other-error":"error de red no identificado como HLS",
  "hidden":"vídeo no visible", "busy":"otra comprobación en curso", "unavailable":"comprobación no disponible",
  "changed":"el vídeo cambió o dejó de cumplir las condiciones",
  "cors":"no se pudo leer la lista respetando CORS, la red o las condiciones del servidor",
  "not-playlist":"lista HLS no reconocida o estructura fuera de la prueba",
  "not-vod":"no se pudo confirmar una lista finalizada bajo demanda",
  "limit":"lista demasiado grande o demasiadas variantes para esta prueba",
  "timeout":"se agotó el tiempo de comprobación",
  "auto-limit":"límite automático alcanzado; puedes comprobar manualmente"
};
function klCorsReason(code){return klCorsReasons[code]||"condición no confirmada";}
klCorsRetry.addEventListener("click",async function(){
  var out=document.getElementById("statsout"),pending=klCorsPending;klCorsPending=null;
  klCorsTrial.hidden=true;
  if(!pending)return;
  var stats=document.getElementById("stats");stats.disabled=true;
  out.textContent="Comprobando listas HLS con CORS normal (hasta 6 s)…";
  try{
    var tabs=await klDiagnosticDeadline(()=>chrome.tabs.query({active:true,currentWindow:true}),1500);
    if(!tabs.length||tabs[0].id!==pending.tabId)throw Error();
    var r=await klDiagnosticDeadline(()=>chrome.tabs.sendMessage(pending.tabId,{type:"khronlive-vod-cors",ticket:pending.ticket},{frameId:0}),8000);
    out.textContent=r&&r.started?"Lista VOD confirmada y reintento iniciado. Cierra el menú y pulsa Play. Si falla, recarga la página.":"Reintento no iniciado: "+klCorsReason(r&&r.reason)+".";
  }catch(e){out.textContent="No se pudo completar la comprobación autorizada.";}
  finally{stats.disabled=false;stats.focus();}
});
document.getElementById("stats").addEventListener("click", async function () {
  var out = document.getElementById("statsout");
  var btn = this, hadFocus=document.activeElement===btn;
  btn.disabled = true;klCorsPending=null;klCorsTrial.hidden=true;
  out.textContent = "Comprobando…";
  try {
    var tabs = await klDiagnosticDeadline(()=>chrome.tabs.query({active:true,currentWindow:true}),1500);
    var mm = await klDiagnosticMemory();
    var mmParsed=readLiveMemory(mm);
    var mem = mmParsed.mb!==null ? "Memoria disponible: "+mmParsed.mb+" MB. " : "Memoria no disponible o muestra caducada. ";
    if(mmParsed.swapUsedMB!==null){mem+="Swap ocupada: "+mmParsed.swapUsedMB+" / "+mmParsed.swapTotalMB+" MB. ";if(mmParsed.swapTotalMB>0&&mmParsed.swapUsedMB/mmParsed.swapTotalMB>=.95)mem+="Swap casi llena; no confirma falta de RAM ni fuga. ";}
    var v = tabs.length ? await klDiagnosticDeadline(()=>chrome.tabs.sendMessage(tabs[0].id,{type:"khronlive-stats"},{frameId:0}),2000).catch(()=>null) : null;
    var state = "Estado no confirmado";
    if (v && v.paused) state="En pausa";
    else if (v && v.position!==null) {
      await new Promise(function(resolve){setTimeout(resolve,1500);});
      var n = await klDiagnosticDeadline(()=>chrome.tabs.sendMessage(tabs[0].id,{type:"khronlive-stats"},{frameId:0}),2000).catch(()=>null);
      if (n && n.position!==null && n.videoId===v.videoId && n.width===v.width && n.height===v.height) {
        state = n.paused ? "En pausa" : n.position > v.position+0.1 ? "Avanza" : "Sin avance en la muestra (1,5 s); no confirma bloqueo";
        v=n;
      }
    }
    var error=v&&({1:"reproducción abortada",2:"error de red",3:"error de decodificación",4:"fuente o formato no admitido"}[v.errorCode]);
    var detail=v?" · Estado de carga: "+(v.ready??"sin dato")+" · Estado de red: "+(v.networkState??"sin dato")+(error?" · Error HTML5 "+v.errorCode+": "+error:"")+(v.rangeOriginError===true?" · Chromium informa de una incompatibilidad de rango/origen HLS.":""):"";
    var auto=v&&v.autoVod;
    var autoText=auto?" · HLS automático: "+({checking:"comprobando listas",started:"reintento iniciado",playing:"Play iniciado", "play-needed":"pulsa Play en el reproductor",rejected:"no iniciado: "+klCorsReason(auto.reason)}[auto.state]||"estado no confirmado"):"";
    var audio=v?" · Audio: "+(v.muted?"silenciado":v.volume===null||v.volume===undefined?"volumen desconocido":"volumen "+v.volume+"%")+(Number.isInteger(v.audioTracks)?" · Pistas declaradas: "+v.audioTracks:""):"";
    if(v&&typeof v.corsTicket==="string"&&tabs.length){klCorsPending={tabId:tabs[0].id,ticket:v.corsTicket};klCorsTrial.hidden=false;}
    out.textContent = mem + (!v ? "No se detecta vídeo accesible en esta pestaña." :
      (v.width+" × "+v.height+" · "+state+
      " · Búfer: "+v.buffer+" s"+(v.total===null?"":" · Fotogramas perdidos: "+v.dropped+" / "+v.total)+detail+audio+autoText+(v.durationKind?" · Duración HTML5: "+({finite:"conocida",live:"directo",unknown:"sin confirmar"}[v.durationKind]||"sin confirmar"):"")+(error&&klCorsTrial.hidden?" · Reintento HLS no disponible: "+klCorsReason(v.corsReason)+".":"")));
  } catch(e) { out.textContent = "Diagnóstico no disponible en esta página."; }
  finally { btn.disabled=false; if(hadFocus&&(document.activeElement===btn||!document.activeElement||document.activeElement===document.body||document.activeElement===document.documentElement))btn.focus(); }
});
