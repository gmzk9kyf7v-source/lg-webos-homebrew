(function(){
'use strict';
var URL='https://epictvparaiphone.top/iphone/';
var log=document.getElementById('log'), buttons=[document.getElementById('portal'),document.getElementById('browser'),document.getElementById('probe')], bridge=null, timer=null, run=0, lines=[];
function report(s){lines.push(String(s));if(lines.length>14)lines.shift();log.textContent=lines.join('\n');}
function save(s){try{localStorage.setItem('epicplus.lastMode',s);}catch(e){}}
function feature(s){try{new Function(s);return 'compatible';}catch(e){return 'no compatible';}}
window.addEventListener('error',function(e){report('Error local: '+(e.message||'desconocido'));});
window.addEventListener('unhandledrejection',function(e){report('Error local de promesa: '+String(e.reason));});
document.addEventListener('keydown',function(e){var k=e.keyCode;if(k===38||k===40||k===37||k===39){var i=buttons.indexOf(document.activeElement);var d=(k===38||k===37)?-1:1;buttons[(i<0?0:(i+d+buttons.length)%buttons.length)].focus();e.preventDefault();}});
buttons[0].addEventListener('click',function(){save('Aplicación');report('Abriendo portal HTTPS...');window.location.assign(URL);});
buttons[1].addEventListener('click',function(){
save('Navegador LG');
if(typeof window.PalmServiceBridge!=='function'){report('La interfaz de lanzamiento no está disponible. Abre el navegador LG manualmente e introduce '+URL);return;}
try{
bridge=new window.PalmServiceBridge();
bridge.onservicecallback=function(raw){try{var r=JSON.parse(raw);report(r.returnValue?'Solicitud de apertura aceptada.':'No se pudo abrir navegador: '+(r.errorCode||'')+' '+(r.errorText||''));}catch(e){report('Respuesta del sistema no interpretable.');}};
bridge.call('luna://com.webos.applicationManager/launch',JSON.stringify({id:'com.webos.app.browser',params:{target:URL}}));
report('Solicitando apertura del navegador LG...');
}catch(e){report('Error de lanzamiento: '+e.message);}
});
buttons[2].addEventListener('click',function(){
var n=++run;if(timer)clearTimeout(timer);lines=[];report('Red indicada por el sistema: '+(navigator.onLine?'conectada':'sin conexión'));
report('Motor: '+navigator.userAgent);
report('Sintaxis moderna (?. / ??): '+feature('return ({a:1})?.a ?? 0;'));
report('fetch: '+(typeof window.fetch==='function'?'disponible':'no disponible'));
if(typeof window.fetch!=='function')return;
report('Probando conexión HTTPS al portal...');var finished=false;
timer=setTimeout(function(){if(n===run&&!finished){finished=true;report('Sin respuesta observable en 12 segundos.');}},12000);
fetch(URL,{mode:'no-cors',credentials:'omit',cache:'no-store'}).then(function(){if(n!==run||finished)return;finished=true;clearTimeout(timer);report('Respuesta de red recibida. No permite conocer el código HTTP ni confirmar catálogo o acceso.');}).catch(function(e){if(n!==run||finished)return;finished=true;clearTimeout(timer);report('No se pudo completar la petición: '+e.message+' (red o política del navegador).');});
});
lines=[];report('Menú local preparado. Usa las flechas y OK del mando.');
try{var last=localStorage.getItem('epicplus.lastMode');if(last)report('Último modo seleccionado: '+last);}catch(e){}
report('Para errores internos del portal, usar Web Inspector de LG.');
buttons[0].focus();
}());
