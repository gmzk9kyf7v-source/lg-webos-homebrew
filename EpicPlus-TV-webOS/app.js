(function(){
'use strict';
var open=document.getElementById('open'), resume=document.getElementById('resume'),
    diagnostic=document.getElementById('diagnostic'), panel=document.getElementById('diagnostics'),
    status=document.getElementById('status'), detail=document.getElementById('detail'),
    bridgeState=document.getElementById('bridgeState'), lastResult=document.getElementById('lastResult'),
    count=document.getElementById('attemptCount');
var browserId='io.github.sarahahzub.chromium', target='https://epictvparaiphone.top/iphone/';
var seq=0, pending=false, timer=null, autoTimer=null, bridge=null, startedAt=0,
    last='Sin intentos', attempts=0, lastEnd=0, lastOK=false, initialized=false;
var WAIT_MS=10000, COOLDOWN_MS=1000;
function hasBridge(){return typeof window.PalmServiceBridge==='function';}
function message(title,description){status.textContent=title;detail.textContent=description;}
function refresh(){
  bridgeState.textContent='Interfaz de webOS: '+(hasBridge()?'disponible':'no disponible');
  lastResult.textContent='Último resultado: '+last;
  count.textContent='Solicitudes en esta sesión del lanzador: '+attempts;
}
function busy(value){
  pending=value;
  open.setAttribute('aria-disabled',value?'true':'false');
  resume.setAttribute('aria-disabled',value?'true':'false');
}
function finish(id,ok,result,description){
  if(id!==seq||!pending)return;
  clearTimeout(timer);timer=null;bridge=null;
  lastEnd=Date.now();lastOK=ok;busy(false);
  last=result+' ('+Math.max(0,lastEnd-startedAt)+' ms)';
  message(result,description);refresh();
}
function launch(mode){
  if(autoTimer!==null){clearTimeout(autoTimer);autoTimer=null;}
  if(pending||(lastOK&&Date.now()-lastEnd<COOLDOWN_MS))return false;
  if(!hasBridge()){
    last='Interfaz de lanzamiento no disponible';
    message('No se puede iniciar Chromium', 'Abre Chromium Browser manualmente desde Homebrew Channel.');
    refresh();return false;
  }
  var id=++seq, payload={id:browserId,params:mode==='resume'?{}:{target:target,fullscreen:true}};
  attempts++;startedAt=Date.now();last='Solicitud en curso';busy(true);refresh();
  message(mode==='resume'?'Volviendo a Chromium…':'Abriendo portal a pantalla completa…',
    'Esperando confirmación de webOS.');
  try{
    bridge=new window.PalmServiceBridge();
    bridge.onservicecallback=function(raw){
      if(id!==seq||!pending)return;
      var result;
      try{result=JSON.parse(raw);}catch(e){
        finish(id,false,'Respuesta no interpretable','Vuelve a pulsar Abrir portal para reintentar.');return;
      }
      if(result&&result.returnValue===true){
        finish(id,true,'Solicitud de apertura aceptada',
          'Si vuelves aquí, usa Volver a Chromium para intentar mantener la sesión o Abrir portal para solicitar la página a pantalla completa.');
      }else{
        var code=result&&result.errorCode!=null?' (código '+String(result.errorCode).slice(0,40)+')':'';
        finish(id,false,'No se pudo abrir Chromium'+code,'Comprueba que Chromium Browser esté instalado y actualizado; después reintenta.');
      }
    };
    timer=setTimeout(function(){
      finish(id,false,'Sin confirmación de webOS','Si Chromium no se abrió, vuelve a pulsar Abrir portal. No se realizará un reintento automático.');
    },WAIT_MS);
    bridge.call('luna://com.webos.applicationManager/launch',JSON.stringify(payload));
  }catch(e){finish(id,false,'Error de lanzamiento','Comprueba Chromium Browser y vuelve a intentarlo.');}
  return true;
}
open.addEventListener('click',function(){launch('portal');});
resume.addEventListener('click',function(){launch('resume');});
diagnostic.addEventListener('click',function(){
  panel.hidden=!panel.hidden;
  diagnostic.setAttribute('aria-expanded',panel.hidden?'false':'true');
  if(!panel.hidden)refresh();
});
var buttons=[open,resume,diagnostic];
document.addEventListener('keydown',function(e){
  var key=e.key||e.keyCode, i=buttons.indexOf(document.activeElement);
  if(i<0)return;
  var next=(key==='ArrowLeft'||key==='ArrowUp'||key===37||key===38)?i-1:
    (key==='ArrowRight'||key==='ArrowDown'||key===39||key===40)?i+1:null;
  if(next!==null){e.preventDefault();buttons[(next+buttons.length)%buttons.length].focus();}
});
// Only a fresh launch or explicit webOS relaunch may open the portal automatically.
// A visibility change alone never opens another tab or sends another request.
function initial(){
  if(initialized)return;initialized=true;
  autoTimer=setTimeout(function(){autoTimer=null;launch('portal');},120);
}
document.addEventListener('webOSLaunch',initial);
document.addEventListener('webOSRelaunch',function(){
  if(!initialized){initial();return;}
  launch('portal');
});
open.focus();refresh();initial();
}());
