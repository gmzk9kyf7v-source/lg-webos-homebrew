"use strict";
// Independent local shortcut list. Serialize edits from multiple home tabs;
// never write settings, native bookmarks, history, or any stable profile.
var klHomeSerial=Promise.resolve(),klHomeWritePending=false,klHomeQueued=0,KL_HOME_WRITE_MS=2000;
async function klHomeWrite(items){
  if(klHomeWritePending)return {ok:false,reason:"Guardado anterior pendiente."};
  klHomeWritePending=true;
  const completion=Promise.resolve().then(()=>chrome.storage.local.set({[LAB_HOME_KEY]:items}))
    .then(()=>({ok:true}),()=>({ok:false,reason:"No se pudo guardar el acceso."}))
    .finally(()=>{klHomeWritePending=false;});
  let timer;
  return Promise.race([completion,new Promise(resolve=>{timer=setTimeout(()=>resolve({ok:false,reason:"Guardado sin confirmar. Espera al resultado antes de editar de nuevo."}),KL_HOME_WRITE_MS);})]).finally(()=>clearTimeout(timer));
}
async function klHomeChange(operation){
  if(klHomeWritePending)return {ok:false,reason:"Guardado anterior pendiente."};
  if(!operation||typeof operation!=="object"||!["add","remove"].includes(operation.kind))return {ok:false,reason:"Operación no válida."};
  const url=labHomeAddress(operation.url);
  if(!url)return {ok:false,reason:"Dirección no válida."};
  const read=await klReadOnly(()=>chrome.storage.local.get(LAB_HOME_KEY));
  if(!read||typeof read!=="object"||Array.isArray(read))return {ok:false,reason:"No se pudo leer el estado de los accesos."};
  const items=labHomeItems(read[LAB_HOME_KEY]);
  let next;
  if(operation.kind==="remove")next=items.filter(item=>item.url!==url);
  else{
    if(items.length>=LAB_HOME_LIMIT)return {ok:false,reason:"Máximo de seis accesos."};
    next=labHomeItems([...items,{name:operation.name,url}]);
    if(next.length!==items.length+1)return {ok:false,reason:"Acceso no válido o duplicado."};
  }
  if(JSON.stringify(next)!==JSON.stringify(items)){
    const written=await klHomeWrite(next);
    if(!written.ok)return written;
  }
  return {ok:true,items:next};
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(!msg||msg.type!=="kl-lab-home-change")return;
  if(!sender||typeof chrome.runtime.id!=="string"||sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL("lab-home.html")){
    reply({ok:false,reason:"Solicitud no autorizada."});return false;
  }
  if(klHomeWritePending||klHomeQueued>=4){reply({ok:false,reason:"Hay un guardado pendiente. Inténtalo más tarde."});return false;}
  klHomeQueued++;
  const task=klHomeSerial.catch(()=>{}).then(()=>klHomeChange(msg.operation)).finally(()=>{klHomeQueued--;});
  klHomeSerial=task.catch(()=>{});
  task.then(reply,()=>reply({ok:false,reason:"No se pudo guardar el acceso."})).catch(()=>{});
  return true;
});
