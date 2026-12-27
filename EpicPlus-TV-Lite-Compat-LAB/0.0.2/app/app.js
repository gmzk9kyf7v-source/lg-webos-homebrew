(function(){
  'use strict';
  var portal='https://epictvparaiphone.top/iphone/',service='luna://com.local.epicplus.tv.lite.compatservice.bridge/';
  var caps=window.__epicCompatProbe(),open=document.getElementById('open'),diag=document.getElementById('diag'),status=document.getElementById('status'),report=document.getElementById('report');
  var supported=caps.nullish==='yes'&&caps.optional==='yes',hasBridge=typeof window.PalmServiceBridge==='function',busy=false,leaving=false,timer=null,bridge=null,stopBridge=null,nonce=null,generation=0;
  function diagnostic(){report.hidden=false;report.textContent='Motor: '+navigator.userAgent+'\nOperadores ?? / ?.: '+caps.nullish+' / '+caps.optional+'\nPalmServiceBridge: '+hasBridge+'\nResolución: '+innerWidth+' × '+innerHeight+'\nNo se abrirá la web sin confirmar la inyección temprana.';}
  function stopToken(token){if(!token||!hasBridge)return;try{stopBridge=new window.PalmServiceBridge();stopBridge.onservicecallback=function(){stopBridge=null;};stopBridge.call(service+'stop',JSON.stringify({nonce:token}));}catch(e){}}
  function fail(message){var token=nonce;nonce=null;generation++;if(timer!==null){clearTimeout(timer);timer=null;}busy=false;open.disabled=!supported||!hasBridge;status.textContent=message;diagnostic();stopToken(token);}
  function makeNonce(){var a=new Uint8Array(16);window.crypto.getRandomValues(a);return Array.from(a).map(function(x){return ('0'+x.toString(16)).slice(-2);}).join('');}
  function start(){if(busy||leaving||document.hidden||!supported||!hasBridge)return;busy=true;open.disabled=true;status.textContent='Preparando el motor de esta aplicación…';var turn=++generation;
    try{nonce=makeNonce();location.hash=nonce;var token=nonce;bridge=new window.PalmServiceBridge();
      bridge.onservicecallback=function(raw){if(turn!==generation||!busy)return;var r;try{r=JSON.parse(raw);}catch(e){fail('Respuesta no válida del servicio.');return;}if(!r||r.returnValue!==true||r.prepared!==true){var reason=r&&r.errorText;var notes={'Caller is not the owning app':'El sistema no ha confirmado la identidad de la aplicación.','Invalid request':'El servicio no admite la solicitud.','An owned session is already starting or active':'Hay una sesión previa en preparación. Cierra la aplicación antes de reintentar.','Compatibility preparation timed out':'El servicio no terminó la preparación a tiempo.','Could not prepare the owned engine session':'No se pudo abrir la sesión local del motor. Puede no estar disponible en esta LG.'};fail(notes[reason]||'No se pudo preparar la compatibilidad. Consulta Diagnóstico.');return;}clearTimeout(timer);timer=null;busy=false;leaving=true;status.textContent='Abriendo Epic+ TV…';try{location.replace(portal);}catch(e){leaving=false;fail('No se pudo navegar.');}};
      timer=setTimeout(function(){if(turn===generation)fail('Tiempo agotado al preparar el motor.');},15000);
      // Navigation waits for the service acknowledgement. Only a random token can be supplied.
      bridge.call(service+'prepare',JSON.stringify({nonce:token}));
    }catch(e){fail('No se pudo conectar con el servicio local.');}
  }
  open.addEventListener('click',start);diag.addEventListener('click',diagnostic);document.addEventListener('keydown',function(e){if(e.keyCode===406){e.preventDefault();diagnostic();}if(e.keyCode===37||e.keyCode===39){e.preventDefault();(document.activeElement===open||open.disabled?diag:open).focus();}});
  document.addEventListener('visibilitychange',function(){if(document.hidden&&busy)fail('Preparación cancelada al ocultarse la app.');});
  window.addEventListener('pagehide',function(){if(!leaving&&busy)fail('Preparación cancelada.');});
  if(supported&&hasBridge){status.textContent='Motor preparado para comprobar la compatibilidad. Pulsa Abrir ahora.';open.focus();}else{open.disabled=true;status.textContent='Falta soporte del motor o del servicio local.';diagnostic();diag.focus();}
}());
