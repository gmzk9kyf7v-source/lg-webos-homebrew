(function(){
'use strict';
var button=document.getElementById('open'),status=document.getElementById('status'),bridge=null,timeout=null,seq=0;
var browserId='io.github.sarahahzub.chromium';
var target='https://epictvparaiphone.top/iphone/';
function message(s){status.textContent=s;}
function launch(){
  var attempt=++seq;
  if(timeout)clearTimeout(timeout);
  if(typeof window.PalmServiceBridge!=='function'){
    message('No está disponible la interfaz de lanzamiento de webOS. Abre Chromium Browser manualmente.');return;
  }
  try{
    bridge=new window.PalmServiceBridge();
    bridge.onservicecallback=function(raw){
      if(attempt!==seq)return;
      clearTimeout(timeout);
      try{
        var result=JSON.parse(raw);
        if(result.returnValue===true){message('Chromium abierto. Si regresas a esta pantalla, pulsa Abrir en Chromium.');}
        else {message('No se pudo abrir Chromium. Comprueba que esté instalado. '+(result.errorCode||'')+' '+(result.errorText||''));}
      }catch(e){message('Respuesta de webOS no interpretable. Intenta abrir Chromium de nuevo.');}
    };
    message('Abriendo Chromium a pantalla completa...');
    timeout=setTimeout(function(){if(attempt===seq)message('No se ha confirmado el lanzamiento. Si Chromium no se abrió, vuelve a pulsar el botón.');},10000);
    bridge.call('luna://com.webos.applicationManager/launch',JSON.stringify({id:browserId,params:{target:target,fullscreen:true}}));
  }catch(e){clearTimeout(timeout);message('Error de lanzamiento: '+e.message);}
}
button.addEventListener('click',launch);
button.focus();
setTimeout(launch,350);
}());
