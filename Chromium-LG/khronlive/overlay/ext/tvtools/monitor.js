"use strict";
(function(){
  var toggle=document.getElementById("monitorToggle"),refresh=document.getElementById("monitorRefresh"),out=document.getElementById("monitorOut"),running=false;
  async function ask(type,button){
    var hadFocus=button&&document.activeElement===button;
    toggle.disabled=true;refresh.disabled=true;
    try{
      var m=await chrome.runtime.sendMessage({type:type});
      if(!m)throw Error();
      running=!!m.running;toggle.textContent=running?"Detener monitor":"Iniciar monitor";
      var end=m.running?Date.now():m.ended||Date.now(),s=m.summary||{samples:0},last=m.last,p=m.playback;
      document.getElementById("summaryOut").textContent=klSummaryText(s);
      document.getElementById("trendOut").textContent=klMemoryTrendText(m.trend||{state:"unknown"});
      document.getElementById("qualityOut").textContent=klQualityText(m.qualitySummary,p);
      document.getElementById("coverageOut").textContent=klCoverageText(m.coverage);
      document.getElementById("healthOut").textContent=klHealthText(m.health);
      if(!last){out.textContent=running?"Monitor activo. Primera muestra en hasta 30 segundos.":"Monitor inactivo. Datos únicamente en RAM.";return;}
      var elapsed=Math.max(0,Math.floor((end-m.started)/60000));
      var state={normal:"Normal",watch:"Vigilancia",low:"Baja",critical:"Crítica",unknown:"Sin dato"}[last.pressure]||"Sin dato";
      out.textContent=(running?"En marcha":"Detenido")+" · "+elapsed+" min de sesión. "+
        "Última muestra: RAM "+(last.mb??"sin dato")+" MiB · swap ocupada "+(last.swapUsed??"sin dato")+" MiB · CPU total del TV "+(last.cpu??"sin dato")+(last.cpu===null?"":" %")+". "+
        (last.gpu==="off"?"GPU desactivada por el port. ":last.gpu==="enabled"?"GPU habilitada según el port. ":"GPU: consulta chrome://gpu si necesitas confirmar. ")+
        "Presión: "+state+". Pestañas cargadas: "+last.loaded+". "+
        (running?(last.mode==="stable"?"Ritmo reducido: 120 s. ":"Ritmo de observación: 30 s. "):"");
      if(p){
        var label={playing:"Avanza",waiting:"Esperando",buffering:"Búfer o posible bloqueo",stalled:"Reloj de vídeo detenido","frame-watch":"Posible congelación de fotogramas (reloj activo)",paused:"Pausa",seeking:"Buscando"}[p.status];
        var reason={offline:"Sin conexión según el navegador", "media-error":"Error indicado por el elemento de vídeo",frames:"Fotogramas detenidos con reloj activo","buffered-stall":"Detención con datos en búfer","buffer-starved":"Búfer insuficiente; origen del fallo no confirmado"}[p.reason];
        out.textContent+=" Reproducción: "+label+(p.live?" · Directo detectado":" · Directo sin confirmar")+" · "+Math.floor((p.playedMs||0)/60000)+" min observados · "+(p.width||0)+" × "+(p.height||0)+" · Búfer "+(p.buffer??"sin dato")+" s.";
        if(reason)out.textContent+=" "+reason+".";
        if(p.frames!==null&&p.dropped!==null)out.textContent+=" Fotogramas perdidos: "+p.dropped+" / "+p.frames+".";
        out.textContent+=p.online?" Red disponible según el navegador (no confirma acceso al servidor).":" Sin conexión detectada.";
        if(p.rtt!==null||p.downlink!==null)out.textContent+=" Estimación del navegador: "+(p.rtt!==null?p.rtt+" ms ":"")+(p.downlink!==null?p.downlink+" Mbps":"")+".";
      }
      var lastEvent=m.lastEvent;
      if(lastEvent){
        var kind={interruption:"Interrupción",frames:"Posible congelación de imagen",resumed:"Avance recuperado",recovery:"Recuperación autorizada",offline:"Desconexión detectada",online:"Red de nuevo disponible"}[lastEvent.kind];
        if(kind)out.textContent+=" Último evento: "+kind+" ("+new Date(lastEvent.at).toLocaleTimeString("es-ES")+").";
      }
    }catch(e){out.textContent="Monitor no disponible. Puedes seguir utilizando el navegador.";}
    finally{toggle.disabled=false;refresh.disabled=false;klRestoreFocus(document,button,hadFocus);}
  }
  toggle.onclick=()=>ask(running?"live-monitor-stop":"live-monitor-start",toggle);
  refresh.onclick=()=>ask("live-monitor-get",refresh);
  var exportBtn=document.getElementById("exportReport"),reportStatus=document.getElementById("reportStatus"),reportText=document.getElementById("reportText");
  exportBtn.onclick=async function(){
    var hadFocus=document.activeElement===exportBtn;
    exportBtn.disabled=true;reportStatus.textContent="Preparando informe local…";
    try{
      var m=await chrome.runtime.sendMessage({type:"live-monitor-get"});if(!m)throw Error();
      var data=klBuildReport(m,Date.now());
      reportText.value=data;reportText.hidden=false;
      try{
        var url=URL.createObjectURL(new Blob([data],{type:"application/json"})),a=document.createElement("a");
        a.href=url;a.download="khronlive-informe-0.9.0.json";document.body.appendChild(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
        reportStatus.textContent="Descarga solicitada. También puedes copiar el informe de abajo.";
      }catch(e){reportStatus.textContent="Puedes copiar el informe de abajo.";}
    }catch(e){reportStatus.textContent="No se pudo preparar el informe.";}
    finally{exportBtn.disabled=false;klRestoreFocus(document,exportBtn,hadFocus);}
  };
  ask("live-monitor-get");
})();
