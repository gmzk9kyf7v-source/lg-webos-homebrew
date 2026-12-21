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
      if(answer.pending)text+="Operación pendiente; se impiden nuevas acciones de memoria. ";
      if(answer.journal==="blocked")text+="Descarga incierta: cierra completamente LAB y vuelve a abrirlo antes de intentar otra. ";
      else if(answer.journal==="unknown")text+="No se ha podido confirmar la reserva; no se autorizarán descargas sin una lectura válida. ";
      else if(!answer.pending)text+="Sin reserva pendiente en este momento. ";
      if(Number.isSafeInteger(answer.timeouts)&&answer.timeouts>=0)text+="Esperas agotadas en este proceso: "+answer.timeouts+".";
      status.textContent=text;
    }catch(e){status.textContent="No se pudo confirmar el estado. No implica que sea seguro descargar pestañas.";}
    finally{clearTimeout(timer);button.disabled=false;}
  };
}
if(typeof document!=="undefined"&&typeof chrome!=="undefined")labHealthInit(document,()=>chrome.runtime.sendMessage({type:"kl-lab-health"}));
