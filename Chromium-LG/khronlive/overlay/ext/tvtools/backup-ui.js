"use strict";
(function(){
  var text=document.getElementById("backupText"),out=document.getElementById("backupStatus"),apply=document.getElementById("backupApply"),file=document.getElementById("backupFile"),pending=null;
  function reset(){pending=null;apply.textContent="Comprobar e importar";}
  text.oninput=reset;
  document.getElementById("backupPrepare").onclick=async function(){
    try{var r=await tvLoad();text.value=klBackupExport(r.settings);reset();out.textContent="Copia preparada. Contiene solo ajustes de Epic Live Tools; no contraseñas, favoritos ni extensiones.";}
    catch(e){out.textContent="No se pudo preparar la copia.";}
  };
  document.getElementById("backupSave").onclick=async function(){
    try{
      var r=await tvLoad(),data=klBackupExport(r.settings);text.value=data;reset();
      var url=URL.createObjectURL(new Blob([data],{type:"application/json"})),a=document.createElement("a");
      a.href=url;a.download="khronlive-ajustes.json";document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);out.textContent="Descarga solicitada. También puedes copiar el texto.";
    }catch(e){out.textContent="No se pudo descargar; utiliza Preparar copia.";}
  };
  file.onchange=async function(){
    try{var f=file.files&&file.files[0];if(!f)return;if(f.size>64000)throw Error();text.value=await f.text();reset();out.textContent="Archivo leído. Comprueba los ajustes antes de importar.";}
    catch(e){reset();out.textContent="Archivo no válido o demasiado grande.";}
  };
  apply.onclick=async function(){
    apply.disabled=true;
    try{
      if(!pending||pending!==text.value){var r=await tvLoad(),preview=klBackupImport(text.value,r.settings);pending=text.value;out.textContent=preview.count+" ajustes válidos. Pulsa Confirmar para aplicarlos. No se modificarán otras extensiones ni el perfil.";apply.textContent="Confirmar importación";}
      else {var current=await tvLoad(),next=klBackupImport(text.value,current.settings);await tvSave(next.settings);reset();out.textContent="Ajustes importados. Reinicia Epic Live si has cambiado el idioma o el modo ligero.";}
    }catch(e){reset();out.textContent="No se aplicó ningún ajuste: "+e.message;}
    finally{apply.disabled=false;}
  };
})();
