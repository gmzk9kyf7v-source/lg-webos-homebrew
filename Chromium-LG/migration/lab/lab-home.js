"use strict";
function labHomeInit(doc,store,navigate,mutate,subscribe){
  const $=id=>doc.getElementById(id);
  const status=msg=>{$("status").textContent=msg;};
  let items=[],ready=false,busy=false,revision=0;
  function paint(){
    const links=$("links");
    const previousRows=[...links.querySelectorAll(".shortcut")];
    const focused=doc.activeElement;
    const focusedIndex=previousRows.findIndex(row=>[...row.children].includes(focused));
    const focusedRow=previousRows[focusedIndex];
    const focusedUrl=focusedRow?.children[0].href;
    // Keep the portal shortcut outside the user-managed list.
    for(const row of previousRows)row.remove();
    const rows=items.map(item=>{
      const row=doc.createElement("div");row.className="shortcut";
      const link=doc.createElement("a");link.href=item.url;link.rel="noreferrer";link.textContent=item.name;
      const remove=doc.createElement("button");remove.className="remove";remove.type="button";remove.textContent="×";
      remove.setAttribute("aria-label","Quitar "+item.name);
      remove.addEventListener("click",()=>save({kind:"remove",url:item.url}));
      row.append(link,remove);links.append(row);
      return row;
    });
    if(focusedRow){
      const currentIndex=items.findIndex(item=>item.url===focusedUrl);
      if(currentIndex>=0){
        rows[currentIndex].children[focused===focusedRow.children[1]?1:0].focus();
      }else{
        // Focus the neighboring link so continued OK presses cannot remove another item.
        const nextRow=rows[Math.min(focusedIndex,rows.length-1)];
        (nextRow?.children[0]??$("go")).focus();
      }
    }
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

// Available only in the explicitly selected new-tab manifest. No history,
// icon or search API calls on load. A grant never auto-displays visited sites.
function labChromiumTools(doc,api,win){
  if(!labHomeEnabled(api)||!api.permissions)return;
  const $=id=>doc.getElementById(id);
  const sites=$("sites"),show=$("showSites"),search=$("defaultSearch"),forget=$("forgetTools");
  const status=text=>{$("toolsStatus").textContent=text;};
  let revision=0,busy=false;
  function clear(){
    revision++;sites.replaceChildren();show.textContent="Mostrar sitios frecuentes";
  }
  function locked(value){
    busy=value;show.disabled=search.disabled=forget.disabled=value;
  }
  function render(rows){
    const unique=new Set();
    if(!Array.isArray(rows))return;
    for(const row of rows.slice(0,40)){
      if(typeof row?.url!=="string"||!/^https:\/\//i.test(row.url))continue;
      const safe=labHomeAddress(row.url);
      if(!safe)continue;
      const url=new URL(safe);
      if(unique.has(url.origin))continue;
      unique.add(url.origin);
      const link=doc.createElement("a"),img=doc.createElement("img");
      link.href=url.origin+"/";link.rel="noreferrer";link.textContent=url.host;
      const icon=new URL(api.runtime.getURL("_favicon/"));
      icon.searchParams.set("pageUrl",link.href);icon.searchParams.set("size","32");
      img.alt="";img.addEventListener("error",()=>img.remove(),{once:true});
      img.src=icon.href;link.prepend(img);sites.append(link);
      if(unique.size===6)break;
    }
  }
  show.onclick=async()=>{
    if(busy)return;
    if(sites.childElementCount){clear();status("");return;}
    const task=++revision;locked(true);
    try{
      const granted=await api.permissions.request({permissions:["topSites","favicon"]});
      if(task!==revision)return;
      if(!granted){status("Sin permiso para mostrar los sitios frecuentes.");return;}
      const rows=await api.topSites.get();
      if(task!==revision)return;
      render(rows);
      if(sites.childElementCount){show.textContent="Ocultar sitios frecuentes";status("Solo se muestran sitios HTTPS. Los enlaces abren su página principal.");}
      else status("No hay sitios HTTPS disponibles.");
    }catch{if(task===revision){clear();status("No se pudieron consultar los sitios frecuentes.");}}
    finally{locked(false);}
  };
  search.onclick=async()=>{
    if(busy)return;
    const entry=$("entry").value,term=labSearchTerm(entry);
    if(!term||labHomeAddress(entry)){status("Escribe una búsqueda. Para navegar, usa Abrir dirección.");return;}
    const task=++revision;locked(true);
    try{
      const granted=await api.permissions.request({permissions:["search"]});
      if(task!==revision||$("entry").value!==entry)return;
      if(!granted){status("Sin permiso para usar el buscador del navegador.");return;}
      await api.search.query({text:term,disposition:"CURRENT_TAB"});
    }catch{if(task===revision)status("No se pudo usar el buscador del navegador.");}
    finally{locked(false);}
  };
  forget.onclick=async()=>{
    if(busy)return;
    clear();locked(true);
    try{
      const names=["topSites","favicon","search"];
      const active=async()=>{
        const {permissions}=await api.permissions.getAll();
        return names.filter(n=>permissions.includes(n));
      };
      const present=await active();
      if(present.length)await api.permissions.remove({permissions:present});
      status((await active()).length?"Quedan permisos por retirar.":"Permisos opcionales retirados.");
    }catch{status("No se pudo confirmar la retirada de permisos.");}
    finally{locked(false);}
  };
  api.permissions.onRemoved.addListener(()=>{clear();status("");});
  win.addEventListener("pagehide",()=>{clear();status("");});
  $("chromiumTools").hidden=false;
}
if(typeof document!=="undefined"&&typeof chrome!=="undefined"&&chrome.runtime?.getManifest){
  labChromiumTools(document,chrome,window);
}
