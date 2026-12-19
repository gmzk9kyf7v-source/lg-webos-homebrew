"use strict";
(function(){
  var toggle=document.getElementById("monitorToggle"),refresh=document.getElementById("monitorRefresh"),out=document.getElementById("monitorOut"),running=false;
  async function ask(type){
    toggle.disabled=true;refresh.disabled=true;
    try{
      var m=await chrome.runtime.sendMessage({type:type});
      if(!m)throw Error();
      running=!!m.running;toggle.textContent=running?"Detener monitor":"Iniciar monitor";
      var summary=document.getElementById("summaryOut");
      if(summary)summary.textContent=klSummaryText(klSummary(m.samples,m.events,m.running?Date.now():m.ended||Date.now()));
      var a=m.samples||[],v=a.filter(s=>typeof s.mb==="number").map(s=>s.mb);
      if(!a.length){out.textContent=running?"Monitor activo. Primera muestra en hasta 30 segundos.":"Monitor inactivo. Solo usa RAM y toma una muestra cada 30 segundos.";return;}
      var elapsed=Math.max(0,Math.floor(((m.running?Date.now():m.ended||a[a.length-1].at)-m.started)/60000));
      var swaps=a.filter(s=>typeof s.swapUsed==="number").map(s=>s.swapUsed);
      var state={normal:"Normal",watch:"Vigilancia",low:"Baja",critical:"Crítica",unknown:"Sin dato"}[a[a.length-1].pressure]||"Sin dato";
      out.textContent=(running?"En marcha":"Detenido")+" · "+elapsed+" min · "+a.length+" muestras. "+
        (v.length?"RAM inicial "+v[0]+" MB · última "+v[v.length-1]+" MB · mínima "+Math.min(...v)+" MB · máxima "+Math.max(...v)+" MB. ":"RAM no disponible. ")+
        (swaps.length?"Swap ocupada: "+swaps[swaps.length-1]+" MB · máxima "+Math.max(...swaps)+" MB (no mide actividad). ":"Swap no disponible. ")+
        (typeof a[a.length-1].cpu==="number"?"CPU total del TV: "+a[a.length-1].cpu+" %. ":"CPU sin dato. ")+
        (a[a.length-1].gpu==="off"?"GPU desactivada por el port. ":a[a.length-1].gpu==="enabled"?"GPU habilitada según el port. ":"GPU: consulta chrome://gpu si necesitas confirmar. ")+
        "Presión: "+state+". Pestañas cargadas: "+a[a.length-1].loaded+". Descargas registradas: "+a.reduce((n,x)=>n+(x.unloads||0),0)+".";
      var p=m.playback;
      if(p){
        var label={playing:"Avanza",waiting:"Esperando",buffering:"Búfer o posible bloqueo",stalled:"Reloj de vídeo detenido","frame-watch":"Posible congelación de fotogramas (reloj activo)",paused:"Pausa",seeking:"Buscando"}[p.status];
        out.textContent+=" Reproducción: "+label+(p.live?" · Directo detectado":" · Directo sin confirmar")+" · "+Math.floor((p.playedMs||0)/60000)+" min observados · "+(p.width||0)+" × "+(p.height||0)+" · Búfer "+(p.buffer??"sin dato")+" s · interrupciones "+(p.interruptions||0)+" · solicitudes de recuperación "+(p.attempts||0)+".";
        if(p.frames!==null&&p.dropped!==null)out.textContent+=" Fotogramas perdidos: "+p.dropped+" / "+p.frames+".";
        out.textContent+=p.online?" Red disponible.":" Sin conexión detectada.";
        if(p.rtt!==null||p.downlink!==null)out.textContent+=" Estimación del navegador: "+(p.rtt!==null?p.rtt+" ms ":"")+(p.downlink!==null?p.downlink+" Mbps":"")+".";
      }
      var ev=m.events||[];
      if(ev.length){
        var last=ev[ev.length-1],kind={interruption:"Interrupción",frames:"Posible congelación de imagen",resumed:"Avance recuperado",recovery:"Recuperación autorizada"}[last.kind];
        out.textContent+=" Último evento: "+kind+" ("+new Date(last.at).toLocaleTimeString("es-ES")+").";
      }
    }catch(e){out.textContent="Monitor no disponible. Puedes seguir utilizando el navegador.";}
    finally{toggle.disabled=false;refresh.disabled=false;}
  }
  toggle.onclick=()=>ask(running?"live-monitor-stop":"live-monitor-start");
  refresh.onclick=()=>ask("live-monitor-get");
  ask("live-monitor-get");
})();
