"use strict";
// Only KhronLive TV Tools settings. Never include third-party extension data, cookies, passwords or history.
function klBackupExport(s) {
  var out={};for(var k of [...Object.keys(KL_BACKUP_ENUMS),...KL_BACKUP_BOOL,"customUA","desktopSites","disabledSites"]){
    if(Object.prototype.hasOwnProperty.call(s,k)){
      try{out[k]=klBackupValue(k,s[k]);}
      catch(e){if(k==="desktopSites"||k==="disabledSites")throw Error("No se puede exportar íntegramente la lista "+k+": "+e.message);}
    }
  }
  var text=JSON.stringify({format:"KhronLive-TV-Tools",version:1,settings:out},null,2)+"\n";
  if(text.length>KL_BACKUP_TEXT_LIMIT)throw Error("La copia es demasiado grande; no se ha omitido ningún ajuste");
  return text;
}
function klBackupImport(text,existing){
  if(typeof text!=="string"||text.length>KL_BACKUP_TEXT_LIMIT)throw Error("El archivo es demasiado grande");
  var data=JSON.parse(text);
  if(!data||data.format!=="KhronLive-TV-Tools"||data.version!==1||!data.settings||Array.isArray(data.settings)||typeof data.settings!=="object")throw Error("Copia no compatible");
  var keys=Object.keys(data.settings);
  if(!keys.length||keys.length>32)throw Error("Copia vacía o no válida");
  var result={...existing};
  for(var k of keys){
    if(k==="autoMonitor"){if(typeof data.settings[k]!=="boolean")throw Error("Ajuste antiguo no válido");continue;}
    result[k]=klBackupValue(k,data.settings[k]);
  }
  delete result.autoMonitor;result.settingsVersion=8;
  return {settings:result,count:keys.length};
}
