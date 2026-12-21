"use strict";
function labHealthInit(doc,request){
  const button=doc.getElementById("labHealthCheck"),status=doc.getElementById("labHealthStatus");
  button.onclick=async()=>{
    if(button.disabled)return;
    button.disabled=true;status.textContent="Comprobando…";
    let timer;
    try{
      const answer=await Promise.race([Promise.resolve().then(request),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("timeout")),4000);})]);
      if(!answer||answer.ok!==true||!["unknown","clear","blocked"].includes(answer.journal))throw Error("unavailable");
      let text="Mantenimiento: "+(answer.mode==="adaptive"?"adaptativo":"clásico")+". ";
      const levels={legacy:"clásico",full:"completo",medium:"medio",saver:"ahorrador"};
      const reasons={baseline:"configuración base",auto:"selección automática",manual:"selección manual",
        "invalid-state":"estado previo no válido","invalid-memory":"lectura de RAM no válida",
        "manual-state-write-failed":"manual sin guardar","auto-state-write-failed":"falló el guardado automático",
        "legacy-state-write-failed":"falló el guardado del modo clásico"};
      const boot=answer.boot;
      if(boot&&typeof boot.level==="string"&&typeof boot.reason==="string"&&
          Object.hasOwn(levels,boot.level)&&Object.hasOwn(reasons,boot.reason)){
        text+="Perfil de memoria al arrancar: "+levels[boot.level]+" ("+reasons[boot.reason]+"). ";
      }else text+="Perfil de memoria al arrancar sin confirmar. ";
      if(answer.pending)text+="Operación pendiente; se impiden nuevas acciones de memoria. ";
      if(answer.journal==="blocked")text+="Descarga incierta: cierra completamente LAB y vuelve a abrirlo antes de intentar otra. ";
      else if(answer.journal==="unknown")text+="No se ha podido confirmar la reserva; no se autorizarán descargas sin una lectura válida. ";
      else if(!answer.pending)text+="Sin reserva pendiente en este momento. ";
      if(Number.isSafeInteger(answer.timeouts)&&answer.timeouts>=0)text+="Esperas agotadas en este proceso: "+answer.timeouts+".";
      if(answer.decoder==="fallback")text+=" Fallo de descodificador antiguo detectado; se solicitan límites conservadores.";
      else if(answer.decoder==="available")text+=" Descodificador anunciado al arranque; reproducción física no verificada.";
      else if(answer.decoder==="conservative")text+=" Capacidad de hardware no confirmada.";
      if(answer.decoderPending||answer.decoderUnconfirmed)text+=" Actualización de capacidades sin confirmar.";
      status.textContent=text;
    }catch(e){status.textContent="No se pudo confirmar el estado. No implica que sea seguro descargar pestañas.";}
    finally{clearTimeout(timer);button.disabled=false;}
  };
}
if(typeof document!=="undefined"&&typeof chrome!=="undefined")labHealthInit(document,()=>chrome.runtime.sendMessage({type:"kl-lab-health"}));
