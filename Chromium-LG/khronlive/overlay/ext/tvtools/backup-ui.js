"use strict";
(function(){
  var text=document.getElementById("backupText"),out=document.getElementById("backupStatus"),apply=document.getElementById("backupApply"),file=document.getElementById("backupFile"),pending=null,readSeq=0,reading=false;
  function reset(){pending=null;apply.textContent="Comprobar e importar";}
  text.oninput=()=>{readSeq++;reading=false;reset();};
  document.getElementById("backupPrepare").onclick=async function(){
    var id=++readSeq;reading=true;reset();
    try{var r=await tvLoad();if(id!==readSeq)return;text.value=klBackupExport(r.settings);reset();out.textContent="Copia preparada. Contiene solo ajustes de Epic Live Tools; no contraseñas, favoritos ni extensiones.";}
    catch(e){if(id===readSeq)out.textContent="No se pudo preparar la copia: "+e.message;}
    finally{if(id===readSeq)reading=false;}
  };
  document.getElementById("backupSave").onclick=async function(){
    var id=++readSeq;reading=true;reset();
    try{
      var r=await tvLoad();if(id!==readSeq)return;
      var data=klBackupExport(r.settings);text.value=data;reset();
      var url=URL.createObjectURL(new Blob([data],{type:"application/json"})),a=document.createElement("a");
      a.href=url;a.download="khronlive-ajustes.json";document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);out.textContent="Descarga solicitada. También puedes copiar el texto.";
    }catch(e){if(id===readSeq)out.textContent="No se pudo descargar: "+e.message;}
    finally{if(id===readSeq)reading=false;}
  };
  file.onchange=async function(){
    var f=file.files&&file.files[0];if(!f)return;
    var id=++readSeq;reading=true;reset();out.textContent="Leyendo archivo…";
    try{
      if(f.size>KL_BACKUP_TEXT_LIMIT)throw Error();
      var raw=await f.text();if(id!==readSeq)return;
      text.value=raw;reset();out.textContent="Archivo leído. Comprueba los ajustes antes de importar.";
    }catch(e){if(id===readSeq){reset();out.textContent="Archivo no válido o demasiado grande.";}}
    finally{if(id===readSeq)reading=false;}
  };
  apply.onclick=async function(){
    if(reading)return;
    apply.disabled=true;
    try{
      var raw=text.value,confirmed=pending===raw&&pending!==null;
      var current=await tvLoad();
      if(raw!==text.value||(confirmed&&pending!==raw))throw Error("La copia cambió; vuelve a comprobarla");
      var preview=klBackupImport(raw,current.settings);
      if(!confirmed){pending=raw;out.textContent=preview.count+" ajustes válidos. Pulsa Confirmar para aplicarlos. No se modificarán otras extensiones ni el perfil.";apply.textContent="Confirmar importación";}
      else {await tvChange({kind:"import",text:raw});reset();out.textContent="Ajustes importados. Reinicia Epic Live si has cambiado el idioma o el modo ligero.";}
    }catch(e){reset();out.textContent="No se aplicó ningún ajuste: "+e.message;}
    finally{apply.disabled=false;}
  };
})();
