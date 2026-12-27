(function(){
  'use strict';
  var portal='https://epictvparaiphone.top/iphone/',service='luna://com.local.epicplus.tv.lite.compatservice.bridge/';
  var caps=window.__epicCompatProbe(),open=document.getElementById('open'),diag=document.getElementById('diag'),status=document.getElementById('status'),report=document.getElementById('report'),actions=document.getElementById('actions');
  var supported=caps.nullish==='yes'&&caps.optional==='yes',hasBridge=typeof window.PalmServiceBridge==='function',busy=false,leaving=false,timer=null,bridge=null,stopBridge=null,nonce=null,generation=0,loaded=document.readyState==='complete',autoAttempted=false,autoTimer=null,retryReady=false,cleaning=false;
  // A bounded rolling history: a single prior normal or uncertain launch is no longer a blocker.
  // Never infer a clean remote exit from a disconnected socket. Two attempts in 12 min stop unattended relaunch.
  var launchKey='__epic_own_local_launch_v005',launchRecord=null,storageOK=false,guardedStart=false,launchTimes=[],WINDOW=720000;
  function recentTime(x,now){return Number.isFinite(x)&&x<=now+60000&&now-x<WINDOW;}
  try{var saved=localStorage.getItem(launchKey),now=Date.now();if(saved&&saved.length<512){var parsed=JSON.parse(saved);if(parsed&&Number.isFinite(parsed.at)&&['preparando','abierto','fallo','cerrado'].indexOf(parsed.state)>=0){launchRecord=parsed;if(parsed.state!=='cerrado'){launchTimes=Array.isArray(parsed.attempts)?parsed.attempts.filter(function(x){return recentTime(x,now);}).slice(-2):recentTime(parsed.at,now)?[parsed.at]:[];}}}localStorage.setItem(launchKey,saved||'');storageOK=true;guardedStart=launchTimes.length>=2;}catch(e){storageOK=false;}
  function markLaunch(state){try{var now=Date.now();launchTimes=launchTimes.filter(function(x){return recentTime(x,now);});if(state==='preparando'){launchTimes.push(now);launchTimes=launchTimes.slice(-2);}if(state==='cerrado')launchTimes=[];localStorage.setItem(launchKey,JSON.stringify({at:now,state:state,attempts:launchTimes}));storageOK=true;}catch(e){storageOK=false;}}
  // Only a supported public Luna query, once. Never send the model name or raw device info to the portal.
  var detectedProfile='balanced',modelRecognized=false,modelInfo='sin modelo reconocido',modelReady=false,modelBridge=null,modelTimer=0,modelAsked=false,resource='auto',memoryGiB=null,sdkMajor=null,deviceDone=true,systemDone=false,modelValue=null;
  function modelProfile(name){
    if(typeof name!=='string'||name.length>60)return null;
    var m=name.toUpperCase().trim().match(/^(?:LG[ -]*)?(?:OLED(\d{2,3})[A-Z][A-Z0-9-]+|(\d{2,3})(?:OLED|QNED|NANO|LB|LF|LH|UJ|UK|UM|UN|UP|UQ|UR|UT|UF|UH|SK|SM|SJ|LA|LN|LM|LX|LK|LJ|LE|LV|LS|LF|PA|PB|PF|PH|PK|PT|PN|PS|Q)[A-Z0-9-]+)$/);
    if(!m)return null;var inches=Number(m[1]||m[2]);
    if([24,27,28,29,32,39,40,42,43,47,48,49,50,55,58,60,65,70,75,77,79,82,83,84,86,88,97,98,100].indexOf(inches)<0)return null;
    return {inch:inches,profile:inches<=43?'large':inches>=65?'compact':'balanced'};
  }
  // Only coarse local resource tiers. RAM capacity is not free memory.
  function resourceTier(){
    if(memoryGiB!==null&&memoryGiB<=1.5||sdkMajor!==null&&sdkMajor<=6)return 'lean';
    if(memoryGiB!==null&&memoryGiB>=2||sdkMajor!==null&&sdkMajor>=7)return 'standard';
    return 'auto';
  }
  function finishProbe(){if(systemDone&&deviceDone)modelDone(modelValue);}
  function modelDone(value){if(modelReady)return;clearTimeout(modelTimer);modelReady=true;
    if(value){modelRecognized=true;detectedProfile=value.profile;modelInfo='modelo reconocido: '+value.inch+' pulgadas estimadas';}
    resource=resourceTier();modelBridge=null;schedule();}
  function detectModel(){if(modelAsked||!hasBridge||!supported)return;modelAsked=true;
    modelTimer=setTimeout(function(){modelDone(modelValue);},180);
    try{var mem=navigator.deviceMemory;if(Number.isFinite(mem)&&mem>0&&mem<=128)memoryGiB=mem;}catch(e){}
    // Use the documented JS API only if already exposed; no SDK or privileged service bundled.
    if(window.webOS&&typeof window.webOS.deviceInfo==='function'){
      deviceDone=false;try{window.webOS.deviceInfo(function(info){if(modelReady)return;var m=info&&typeof info.ddrSize==='string'&&info.ddrSize.match(/^(\d+(?:\.\d+)?)G(?:B)?$/i);if(m&&Number(m[1])>0&&Number(m[1])<=128)memoryGiB=Number(m[1]);deviceDone=true;finishProbe();});}catch(e){deviceDone=true;}
    }
    try{modelBridge=new window.PalmServiceBridge();modelBridge.onservicecallback=function(raw){if(modelReady||systemDone)return;try{var r=JSON.parse(raw);if(r&&r.returnValue===true){modelValue=modelProfile(r.modelName);var m=typeof r.sdkVersion==='string'&&r.sdkVersion.match(/^(\d{1,2})(?:\.|$)/);if(m&&Number(m[1])>0)sdkMajor=Number(m[1]);}}catch(e){}systemDone=true;finishProbe();};modelBridge.call('luna://com.webos.service.tv.systemproperty/getSystemInfo',JSON.stringify({keys:['modelName','sdkVersion']}));}catch(e){systemDone=true;finishProbe();}
  }
  function refresh(){open.disabled=busy||leaving||cleaning||!supported||!hasBridge||!retryReady;}
  function schedule(){if(!loaded||document.hidden||autoAttempted||autoTimer!==null||!supported||!hasBridge)return;if(!modelReady){detectModel();return;}autoTimer=setTimeout(function(){autoTimer=null;if(!document.hidden&&!autoAttempted)start();},0);}
  function diagnostic(){actions.hidden=false;report.hidden=false;report.textContent='Motor: '+navigator.userAgent+'\nOperadores ?? / ?.: '+caps.nullish+' / '+caps.optional+'\nPalmServiceBridge: '+hasBridge+'\nResolución: '+innerWidth+' × '+innerHeight+'\nRegistro local: '+(storageOK?'disponible':'no disponible')+' · anterior: '+(launchRecord?launchRecord.state+' hace '+Math.max(0,Math.round((Date.now()-launchRecord.at)/1000))+'s':'sin datos')+'\nPerfil de pantalla: '+detectedProfile+' · '+modelInfo+'\nRecursos: '+resource+' (capacidad orientativa, no RAM libre)\nIntentos recientes: '+launchTimes.length+'\nEl registro no confirma si webOS se reinició.\nNo se abrirá la web sin confirmar la inyección temprana.';}
  function stopToken(token){if(!token||!hasBridge)return;cleaning=true;refresh();var done=false,cleanupTimer=setTimeout(finish,1200);
    function finish(){if(done)return;done=true;clearTimeout(cleanupTimer);cleaning=false;stopBridge=null;refresh();if(!document.hidden&&!open.disabled&&document.activeElement===diag)open.focus();}
    try{stopBridge=new window.PalmServiceBridge();stopBridge.onservicecallback=finish;stopBridge.call(service+'stop',JSON.stringify({nonce:token}));}catch(e){finish();}
  }
  function fail(message){markLaunch('fallo');var token=nonce;nonce=null;generation++;if(timer!==null){clearTimeout(timer);timer=null;}busy=false;leaving=false;retryReady=true;status.textContent=message;diagnostic();stopToken(token);refresh();(open.disabled?diag:open).focus();}
  function makeNonce(){var a=new Uint8Array(16);window.crypto.getRandomValues(a);return Array.from(a).map(function(x){return ('0'+x.toString(16)).slice(-2);}).join('');}
  function start(manual){if(busy||leaving||cleaning||document.hidden||!supported||!hasBridge)return;autoAttempted=true;retryReady=false;busy=true;refresh();actions.hidden=true;report.hidden=true;status.textContent='Preparando el motor de esta aplicación…';markLaunch('preparando');if(!storageOK&&!manual){busy=false;retryReady=true;status.textContent='No se puede guardar el registro. Confirma manualmente para abrir.';diagnostic();refresh();return;}var turn=++generation;
    try{nonce=makeNonce();location.hash=nonce;var token=nonce;bridge=new window.PalmServiceBridge();
      bridge.onservicecallback=function(raw){if(turn!==generation||!busy)return;var r;try{r=JSON.parse(raw);}catch(e){fail('Respuesta no válida del servicio.');return;}if(!r||r.returnValue!==true||r.prepared!==true){var reason=r&&r.errorText;var notes={'Caller is not the owning app':'El sistema no ha confirmado la identidad de la aplicación.','Invalid request':'El servicio no admite la solicitud.','An owned session is already starting or active':'Hay una sesión previa en preparación. Cierra la aplicación antes de reintentar.','Compatibility preparation timed out':'El servicio no terminó la preparación a tiempo.','Could not prepare the owned engine session':'No se pudo abrir la sesión local del motor. Puede no estar disponible en esta LG.'};fail(notes[reason]||'No se pudo preparar la compatibilidad. Consulta Diagnóstico.');return;}clearTimeout(timer);timer=null;busy=false;leaving=true;status.textContent='Abriendo Epic+ TV…';markLaunch('abierto');try{location.replace(portal);}catch(e){leaving=false;fail('No se pudo navegar.');}};
      timer=setTimeout(function(){if(turn===generation)fail('Tiempo agotado al preparar el motor.');},15000);
      // Navigation waits for the service acknowledgement. Only a random token can be supplied.
      var request={nonce:token};if(modelRecognized)request.profile=detectedProfile;if(resource!=='auto')request.resource=resource;bridge.call(service+'prepare',JSON.stringify(request));
    }catch(e){fail('No se pudo conectar con el servicio local.');}
  }
  open.addEventListener('click',function(){if(retryReady&&!open.disabled)start(true);});diag.addEventListener('click',diagnostic);document.addEventListener('keydown',function(e){if(e.keyCode===406){e.preventDefault();diagnostic();diag.focus();}if(!actions.hidden&&(e.keyCode===37||e.keyCode===39)){e.preventDefault();(document.activeElement===open||open.disabled?diag:open).focus();}});
  var backAt=0,backTimer=0,backNotice=null;
  function clearBack(){clearTimeout(backTimer);backAt=0;if(backNotice){backNotice.remove();backNotice=null;}}
  document.addEventListener('keydown',function(e){if(!e.isTrusted)return;if(e.keyCode!==461){clearBack();return;}if(e.repeat)return;e.preventDefault();e.stopImmediatePropagation();var now=Date.now();if(backAt&&now-backAt<=3000&&now-backAt>=250){clearBack();if(!busy&&!leaving)markLaunch('cerrado');window.close();return;}if(backAt&&now-backAt<250)return;clearBack();backAt=now;backNotice=document.createElement('div');backNotice.setAttribute('role','status');backNotice.style.cssText='position:fixed;left:50%;bottom:16%;transform:translateX(-50%);background:#141a24;padding:14px 26px;color:white;border:1px solid #acb6c8;border-radius:12px;z-index:100;font:600 22px sans-serif';backNotice.textContent='Pulsa Atrás de nuevo para salir';document.body.appendChild(backNotice);backTimer=setTimeout(clearBack,3000);},true);
  window.addEventListener('pagehide',clearBack);document.addEventListener('visibilitychange',function(){if(document.hidden)clearBack();});
  document.addEventListener('visibilitychange',function(){if(document.hidden&&busy)fail('Preparación cancelada al ocultarse la app.');else if(!document.hidden)schedule();});
  window.addEventListener('pagehide',function(){if(!leaving&&busy)fail('Preparación cancelada.');});
  window.addEventListener('load',function(){loaded=true;schedule();});
  if(supported&&hasBridge&&(guardedStart||!storageOK)){autoAttempted=true;retryReady=true;status.textContent=guardedStart?'Varios inicios recientes detectados. Confirma manualmente para evitar bucles de reinicio.':'No se puede guardar el registro de inicio. Confirma manualmente para abrir.';diagnostic();refresh();diag.focus();if(!document.hidden)detectModel();}else if(supported&&hasBridge){status.textContent='Abriendo Epic+ TV…';schedule();}else{autoAttempted=true;refresh();status.textContent='Falta soporte del motor o del servicio local.';diagnostic();diag.focus();}
}());
