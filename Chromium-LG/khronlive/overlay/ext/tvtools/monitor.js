"use strict";
(function(){
  var toggle=document.getElementById("monitorToggle"),refresh=document.getElementById("monitorRefresh"),out=document.getElementById("monitorOut"),running=false;
  async function ask(type){
    toggle.disabled=true;refresh.disabled=true;
    try{
      var m=await chrome.runtime.sendMessage({type:type});
      if(!m)throw Error();
      running=!!m.running;toggle.textContent=running?"Detener monitor":"Iniciar monitor";
      var a=m.samples||[],v=a.filter(s=>typeof s.mb==="number").map(s=>s.mb);
      if(!a.length){out.textContent="Monitor inactivo. Solo usa RAM y toma una muestra cada 30 segundos.";return;}
      var elapsed=Math.max(0,Math.floor(((m.running?Date.now():m.ended||a[a.length-1].at)-m.started)/60000));
      var swaps=a.filter(s=>typeof s.swapUsed==="number").map(s=>s.swapUsed);
      var state={normal:"Normal",watch:"Vigilancia",low:"Baja",critical:"Crítica",unknown:"Sin dato"}[a[a.length-1].pressure]||"Sin dato";
      out.textContent=(running?"En marcha":"Detenido")+" · "+elapsed+" min · "+a.length+" muestras. "+
        (v.length?"RAM inicial "+v[0]+" MB · última "+v[v.length-1]+" MB · mínima "+Math.min(...v)+" MB · máxima "+Math.max(...v)+" MB. ":"RAM no disponible. ")+
        (swaps.length?"Swap ocupada: "+swaps[swaps.length-1]+" MB · máxima "+Math.max(...swaps)+" MB (no mide actividad). ":"Swap no disponible. ")+
        "Presión: "+state+". Pestañas cargadas: "+a[a.length-1].loaded+". Descargas registradas: "+a.reduce((n,x)=>n+(x.unloads||0),0)+".";
    }catch(e){out.textContent="Monitor no disponible. Puedes seguir utilizando el navegador.";}
    finally{toggle.disabled=false;refresh.disabled=false;}
  }
  toggle.onclick=()=>ask(running?"live-monitor-stop":"live-monitor-start");
  refresh.onclick=()=>ask("live-monitor-get");
  ask("live-monitor-get");
})();
