"use strict";
function labHomeInit(doc,store,navigate,mutate,subscribe){
  const $=id=>doc.getElementById(id);
  const status=msg=>{$("status").textContent=msg;};
  let items=[],ready=false,busy=false,revision=0;
  function paint(){
    const links=$("links");
    // Keep the portal shortcut outside the user-managed list.
    for(const child of [...links.querySelectorAll(".shortcut")])child.remove();
    items.forEach((item,index)=>{
      const row=doc.createElement("div");row.className="shortcut";
      const link=doc.createElement("a");link.href=item.url;link.rel="noreferrer";link.textContent=item.name;
      const remove=doc.createElement("button");remove.className="remove";remove.type="button";remove.textContent="×";
      remove.setAttribute("aria-label","Quitar "+item.name);
      remove.addEventListener("click",()=>save({kind:"remove",url:item.url}));
      row.append(link,remove);links.append(row);
    });
  }
  async function save(operation){
    if(!ready||busy){status("Espera a que termine el guardado.");return false;}
    busy=true;const observed=revision;
    try{
      const answer=await mutate(operation);
      if(!answer||answer.ok!==true){status(answer&&answer.reason||"No se pudo guardar.");return false;}
      if(revision===observed){items=labHomeItems(answer.items);paint();}
      status("Accesos guardados.");return true;
    }catch(e){status("No se ha confirmado el guardado. Comprueba los accesos antes de repetirlo.");return false;}
    finally{busy=false;}
  }
  $("go").addEventListener("click",()=>{
    const url=labHomeAddress($("entry").value);if(url)navigate(url);else status("Introduce una dirección HTTPS válida.");
  });
  $("searchForm").addEventListener("submit",e=>{
    e.preventDefault();const url=labHomeDestination($("provider").value,$("entry").value);
    if(url)navigate(url);else status("Introduce una dirección HTTPS válida o una búsqueda.");
  });
  $("addForm").addEventListener("submit",async e=>{
    e.preventDefault();const name=$("label").value.trim(),url=labHomeAddress($("address").value);
    const next=labHomeItems([...items,{name,url}]);
    if(items.length>=LAB_HOME_LIMIT){status("Máximo de seis accesos.");return;}
    if(next.length!==items.length+1){status("Nombre o dirección no válidos, o acceso duplicado.");return;}
    if(await save({kind:"add",name,url})){$("label").value="";$("address").value="";}
  });
  // Leave native input/IME and select keys alone. Arrow keys move among
  // actionable controls only from a focused non-editable control.
  doc.addEventListener("keydown",e=>{
    if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const active=doc.activeElement;if(!active||/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)||active.isContentEditable)return;
    const controls=[...doc.querySelectorAll("a[href],button,input,select,summary")].filter(el=>!el.disabled&&el.getClientRects().length);
    const i=controls.indexOf(active);if(i<0)return;
    const n=i+(e.key==="ArrowLeft"||e.key==="ArrowUp"?-1:1);
    if(n>=0&&n<controls.length){e.preventDefault();controls[n].focus();}
  });
  subscribe(value=>{revision++;items=labHomeItems(value);ready=true;paint();});
  const observed=revision;
  let timer;
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("timeout")),1500);});
  return Promise.race([Promise.resolve().then(()=>store.get(LAB_HOME_KEY)),timeout]).then(value=>{
    if(revision===observed){items=labHomeItems(value&&value[LAB_HOME_KEY]);ready=true;paint();}
  }).catch(()=>{if(!ready)status("No se pudieron leer los accesos guardados. Navegar y buscar siguen disponibles.");}).finally(()=>clearTimeout(timer));
}
if(typeof document!=="undefined"&&typeof chrome!=="undefined"&&chrome.storage&&chrome.storage.local){
  labHomeInit(document,chrome.storage.local,url=>location.assign(url),
    operation=>chrome.runtime.sendMessage({type:"kl-lab-home-change",operation}),
    listener=>chrome.storage.onChanged.addListener((changes,area)=>{if(area==="local"&&changes[LAB_HOME_KEY])listener(changes[LAB_HOME_KEY].newValue);}));

}
