"use strict";
// Prepare one experiment at a time. Never modify a native file, invoke a
// native host, reset browser settings or enable diagnostic guard bypasses.
const LAB_EXPERIMENTS=Object.freeze({
  base:{label:"Base conservadora (sin opciones LAB)",line:"",note:"Permite volver al comportamiento base de LAB; no vuelve a Chromium 1.1.26."},
  adaptive:{label:"Mantenimiento adaptativo",line:"maintenance=adaptive",note:"Reduce consultas redundantes de pestañas cuando la RAM está normal."},
  home:{label:"Inicio ligero",line:"startpage=lite",note:"Solo abre la página local al iniciar sin un destino ni restauración personalizada."},
  newtab:{label:"Inicio de Epic en cada pestaña nueva",line:"newtab=home",note:"Usa la página local de Epic en las pestañas nuevas. Los sitios frecuentes, los iconos y el buscador del navegador requieren permiso al usarlos."},
  ntp:{label:"Nueva pestaña aligerada",line:"newtab=lite",note:"Desactiva componentes nativos opcionales de la página de nueva pestaña."},
  auto:{label:"Perfil de memoria automático",line:"memprofile=auto",note:"Selecciona un perfil según RAM disponible y total; probar cambios de nivel."},
  resetAuto:{label:"Recalcular el perfil automático",line:"memprofile=auto",note:"Vuelve a elegir el nivel según la RAM al arrancar. Se aplica una vez por identificador. Para pedir otro recálculo vuelve a seleccionar esta opción."},
  full:{label:"Perfil de memoria completo",line:"memprofile=full",note:"No activa Lite adicional. No cambia la selección Lite del usuario."},
  medium:{label:"Perfil de memoria medio",line:"memprofile=medium",note:"Aligera componentes de nueva pestaña."},
  saver:{label:"Perfil de memoria ahorrador",line:"memprofile=saver",note:"Aligera nueva pestaña y puede activar Lite automático; medir rendimiento de JavaScript."},
  storage:{label:"Almacenamiento en proceso",line:"storage=in-process",note:"Experimental: medir bloqueo de E/S, recuperación y persistencia."},
  nav:{label:"Recuperación de memoria al navegar",line:"navtrim=on",note:"Experimental: medir pausas y reproducción en cambios de página."},
  cache:{label:"Purga de caché ahorradora",line:"cachetrim=saver",note:"Experimental: medir recargas, pausas y buffering."},
  hdr:{label:"Compatibilidad HDR",line:"hdr=on",note:"Solo si NDL nuevo y capacidad TV confirmada; no garantiza reproducción HDR."},
  dolby:{label:"Compatibilidad Dolby",line:"dolby=on",note:"Solo si NDL nuevo y el lanzador anuncia el códec; no garantiza descodificación."}
});
function labExperimentText(key,reset){
  if(typeof key!=="string"||!Object.hasOwn(LAB_EXPERIMENTS,key))return null;
  const line=LAB_EXPERIMENTS[key].line;
  if(key==="resetAuto"){
    if(typeof reset!=="string"||reset.length!==32||!/^[a-f0-9]{32}$/.test(reset))return null;
    return line+"\nmemreset="+reset+"\n";
  }
  return line?line+"\n":"";
}
function labConfigInit(doc,download){
  const select=doc.getElementById("labExperimentChoice"),out=doc.getElementById("labExperimentText"),
    note=doc.getElementById("labExperimentNote"),button=doc.getElementById("labExperimentDownload");
  for(const [key,item] of Object.entries(LAB_EXPERIMENTS)){
    const o=doc.createElement("option");o.value=key;o.textContent=item.label;select.appendChild(o);
  }
  select.value="base";
  let reset;
  function show(){
    reset=undefined;
    if(select.value==="resetAuto"){
      try{
        const id=crypto.getRandomValues(new Uint8Array(16));
        reset=Array.from(id,n=>n.toString(16).padStart(2,"0")).join("");
      }catch{/* Leave the reset action disabled when the ID cannot be created. */}
    }
    const text=labExperimentText(select.value,reset);
    out.value=text===null?"":text;button.disabled=text===null;
    note.textContent=text===null?(select.value==="resetAuto"?"No se pudo generar el identificador de reinicio.":"Selección no válida."):LAB_EXPERIMENTS[select.value].note;
  }
  select.onchange=show;show();
  button.onclick=()=>{
    const text=labExperimentText(select.value,reset);
    if(text===null)return;
    try{download(text);note.textContent="Archivo preparado. No se ha aplicado ningún cambio. Guarda antes una copia de tu media.opts anterior.";}
    catch(e){note.textContent="No se pudo preparar la descarga. Puedes seleccionar el texto de configuración.";}
  };
}
if(typeof document!=="undefined")labConfigInit(document,text=>{
  const url=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
  try{
    const a=document.createElement("a");a.href=url;a.download="media.opts";a.click();
  }finally{setTimeout(()=>URL.revokeObjectURL(url),2000);}
});
