"use strict";
// Independent local shortcut list. Serialize edits from multiple home tabs;
// never write settings, native bookmarks, history, or any stable profile.
var klHomeSerial=Promise.resolve();
async function klHomeChange(operation){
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
  if(JSON.stringify(next)!==JSON.stringify(items))await chrome.storage.local.set({[LAB_HOME_KEY]:next});
  return {ok:true,items:next};
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(!msg||msg.type!=="kl-lab-home-change")return;
  if(!sender||typeof chrome.runtime.id!=="string"||sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL("lab-home.html")){
    reply({ok:false,reason:"Solicitud no autorizada."});return false;
  }
  const task=klHomeSerial.catch(()=>{}).then(()=>klHomeChange(msg.operation));
  klHomeSerial=task.catch(()=>{});
  task.then(reply,()=>reply({ok:false,reason:"No se pudo guardar el acceso."})).catch(()=>{});
  return true;
});
