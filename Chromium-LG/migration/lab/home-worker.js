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
  if(!klTrustedExtensionPage(sender,["lab-home.html","home.html"])){
    reply({ok:false,reason:"Solicitud no autorizada."});return false;
  }
  if(klHomeWritePending||klHomeQueued>=4){reply({ok:false,reason:"Hay un guardado pendiente. Inténtalo más tarde."});return false;}
  klHomeQueued++;
  const task=klHomeSerial.catch(()=>{}).then(()=>klHomeChange(msg.operation)).finally(()=>{klHomeQueued--;});
  klHomeSerial=task.catch(()=>{});
  task.then(reply,()=>reply({ok:false,reason:"No se pudo guardar el acceso."})).catch(()=>{});
  return true;
});

// An unpacked extension can leave a stale new-tab override after restoring
// the original manifest. Only handle newly created, native, empty tabs.
// Recheck the target once before acting. A failed or delayed read, a popup,
// an explicit URL or any uncertainty leaves the browser in control.
async function labOpenHome(api,tab){
  const ntp="chrome://newtab/";
  const eligible=t=>t&&Number.isInteger(t.id)&&t.id>=0&&t.active===true&&!t.incognito&&
    t.openerTabId==null&&!t.pinned&&!t.discarded&&!t.audible&&
    (!t.url||t.url===ntp)&&(!t.pendingUrl||t.pendingUrl===ntp);
  if(!eligible(tab))return;
  try{
    const started=Date.now();
    const current=await api.tabs.get(tab.id);
    const elapsed=Date.now()-started;
    if(elapsed<0||elapsed>1000||!eligible(current)||current.id!==tab.id||current.windowId!==tab.windowId||
        (current.pendingUrl||current.url)!==ntp)return;
    await api.tabs.update(tab.id,{url:api.runtime.getURL("home.html")});
  }catch{/* Closing the new tab or losing access requires no intervention. */}
}
if(labHomeEnabled(chrome)){
  chrome.tabs.onCreated.addListener(tab=>labOpenHome(chrome,tab));
}
