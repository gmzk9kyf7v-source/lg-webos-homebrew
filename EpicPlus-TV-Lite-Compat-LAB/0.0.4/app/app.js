(function(){
  'use strict';
  var portal='https://epictvparaiphone.top/iphone/',service='luna://com.local.epicplus.tv.lite.compatservice.bridge/';
  var caps=window.__epicCompatProbe(),open=document.getElementById('open'),diag=document.getElementById('diag'),status=document.getElementById('status'),report=document.getElementById('report'),actions=document.getElementById('actions');
  var supported=caps.nullish==='yes'&&caps.optional==='yes',hasBridge=typeof window.PalmServiceBridge==='function',busy=false,leaving=false,timer=null,bridge=null,stopBridge=null,nonce=null,generation=0,loaded=document.readyState==='complete',autoAttempted=false,autoTimer=null,retryReady=false,cleaning=false;
  function refresh(){open.disabled=busy||leaving||cleaning||!supported||!hasBridge||!retryReady;}
  function schedule(){if(!loaded||document.hidden||autoAttempted||autoTimer!==null||!supported||!hasBridge)return;autoTimer=setTimeout(function(){autoTimer=null;if(!document.hidden&&!autoAttempted)start();},100);}
  function diagnostic(){actions.hidden=false;report.hidden=false;report.textContent='Motor: '+navigator.userAgent+'\nOperadores ?? / ?.: '+caps.nullish+' / '+caps.optional+'\nPalmServiceBridge: '+hasBridge+'\nResolución: '+innerWidth+' × '+innerHeight+'\nNo se abrirá la web sin confirmar la inyección temprana.';}
  function stopToken(token){if(!token||!hasBridge)return;cleaning=true;refresh();var done=false,cleanupTimer=setTimeout(finish,1200);
    function finish(){if(done)return;done=true;clearTimeout(cleanupTimer);cleaning=false;stopBridge=null;refresh();if(!document.hidden&&!open.disabled&&document.activeElement===diag)open.focus();}
    try{stopBridge=new window.PalmServiceBridge();stopBridge.onservicecallback=finish;stopBridge.call(service+'stop',JSON.stringify({nonce:token}));}catch(e){finish();}
  }
  function fail(message){var token=nonce;nonce=null;generation++;if(timer!==null){clearTimeout(timer);timer=null;}busy=false;leaving=false;retryReady=true;status.textContent=message;diagnostic();stopToken(token);refresh();(open.disabled?diag:open).focus();}
  function makeNonce(){var a=new Uint8Array(16);window.crypto.getRandomValues(a);return Array.from(a).map(function(x){return ('0'+x.toString(16)).slice(-2);}).join('');}
  function start(){if(busy||leaving||cleaning||document.hidden||!supported||!hasBridge)return;autoAttempted=true;retryReady=false;busy=true;refresh();actions.hidden=true;report.hidden=true;status.textContent='Preparando el motor de esta aplicación…';var turn=++generation;
    try{nonce=makeNonce();location.hash=nonce;var token=nonce;bridge=new window.PalmServiceBridge();
      bridge.onservicecallback=function(raw){if(turn!==generation||!busy)return;var r;try{r=JSON.parse(raw);}catch(e){fail('Respuesta no válida del servicio.');return;}if(!r||r.returnValue!==true||r.prepared!==true){var reason=r&&r.errorText;var notes={'Caller is not the owning app':'El sistema no ha confirmado la identidad de la aplicación.','Invalid request':'El servicio no admite la solicitud.','An owned session is already starting or active':'Hay una sesión previa en preparación. Cierra la aplicación antes de reintentar.','Compatibility preparation timed out':'El servicio no terminó la preparación a tiempo.','Could not prepare the owned engine session':'No se pudo abrir la sesión local del motor. Puede no estar disponible en esta LG.'};fail(notes[reason]||'No se pudo preparar la compatibilidad. Consulta Diagnóstico.');return;}clearTimeout(timer);timer=null;busy=false;leaving=true;status.textContent='Abriendo Epic+ TV…';try{location.replace(portal);}catch(e){leaving=false;fail('No se pudo navegar.');}};
      timer=setTimeout(function(){if(turn===generation)fail('Tiempo agotado al preparar el motor.');},15000);
      // Navigation waits for the service acknowledgement. Only a random token can be supplied.
      bridge.call(service+'prepare',JSON.stringify({nonce:token}));
    }catch(e){fail('No se pudo conectar con el servicio local.');}
  }
  open.addEventListener('click',function(){if(retryReady&&!open.disabled)start();});diag.addEventListener('click',diagnostic);document.addEventListener('keydown',function(e){if(e.keyCode===406){e.preventDefault();diagnostic();diag.focus();}if(!actions.hidden&&(e.keyCode===37||e.keyCode===39)){e.preventDefault();(document.activeElement===open||open.disabled?diag:open).focus();}});
  document.addEventListener('visibilitychange',function(){if(document.hidden&&busy)fail('Preparación cancelada al ocultarse la app.');else if(!document.hidden)schedule();});
  window.addEventListener('pagehide',function(){if(!leaving&&busy)fail('Preparación cancelada.');});
  window.addEventListener('load',function(){loaded=true;schedule();});
  if(supported&&hasBridge){status.textContent='Abriendo Epic+ TV…';schedule();}else{autoAttempted=true;refresh();status.textContent='Falta soporte del motor o del servicio local.';diagnostic();diag.focus();}
}());
