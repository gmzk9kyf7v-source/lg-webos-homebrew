"use strict";
// Only KhronLive TV Tools settings. Never include third-party extension data, cookies, passwords or history.
var KL_BACKUP_ENUMS={
  profile:["live","performance","quality","economy","custom"],maxBitrate:[0,3,5,8,12],
  maxRes:["auto",2160,1080,720,480,360],maxFps:["auto",60,30],codec:["auto","h264"],
  uaMode:["iphone","tv","desktop","custom"],lite:["auto","on","off"],discardMinutes:["auto",0,5,15,30,60],
  tabLimit:[0,2,3,5,8,10],screenSaver:["auto","off"],browserLanguage:["es","en-US"]
};
var KL_BACKUP_BOOL=["googleDesktop","pauseHidden","immersive","autoRecovery","autoVodRetry","pageDark","autoHidePointer"];
function klBackupValue(key,value){
  if(Object.prototype.hasOwnProperty.call(KL_BACKUP_ENUMS,key)){
    if(!KL_BACKUP_ENUMS[key].includes(value))throw Error("Valor no válido: "+key);return value;
  }
  if(KL_BACKUP_BOOL.includes(key)){if(typeof value!=="boolean")throw Error("Valor no válido: "+key);return value;}
  if(key==="customUA"){if(typeof value!=="string"||value.length>1024||/[\r\n\x00]/.test(value))throw Error("Agente no válido");return value;}
  if(["desktopSites","disabledSites"].includes(key)){
    if(!Array.isArray(value)||value.length>200||value.some(v=>typeof v!=="string"||v.length>253||!/^\[?[A-Za-z0-9._:-]+\]?$/.test(v)))throw Error("Lista de webs no válida");
    return [...new Set(value)];
  }
  throw Error("Ajuste no reconocido: "+key);
}
function klBackupExport(s) {
  var out={};for(var k of [...Object.keys(KL_BACKUP_ENUMS),...KL_BACKUP_BOOL,"customUA","desktopSites","disabledSites"]){
    if(Object.prototype.hasOwnProperty.call(s,k)){try{out[k]=klBackupValue(k,s[k]);}catch(e){/* omit unsupported legacy value */}}
  }
  return JSON.stringify({format:"KhronLive-TV-Tools",version:1,settings:out},null,2)+"\n";
}
function klBackupImport(text,existing){
  if(typeof text!=="string"||text.length>64000)throw Error("El archivo es demasiado grande");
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
