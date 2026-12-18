(function(){
'use strict';
const $=id=>document.getElementById(id), menu=$('menu'),panel=$('panel');
const portal='https://epictvparaiphone.top/iphone/', browser='io.github.sarahahzub.chromium';
const version='0.5.3',root='https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/';
const defaults={mode:0,delay:5,full:true}, modes=['Manual','Cuenta atrás','Rápido'];
let active='',pending=false,seq=0,bridge=null,request=null,timer=null,attempts=0,last='Sin intentos',lastOK=0;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch(e){return fallback;}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch(e){return false;}}
let prefs=read('start51',defaults), favorites=read('favorites51',[]);
if(![0,1,2].includes(prefs.mode)||![5,10,15].includes(prefs.delay)||typeof prefs.full!=='boolean')prefs=defaults;
function clean(value){
 try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=1024)return u.href;}catch(e){}
 return '';
}
if(!Array.isArray(favorites))favorites=[];
favorites=favorites.filter(x=>typeof x==='string'&&clean(x)).slice(0,12);
function say(s){$('status').textContent=s;}
function clock(){const d=new Date();$('clock').textContent=d.toLocaleDateString('es-ES')+'   ·   '+d.toTimeString().slice(0,5);}
clock();setInterval(clock,30000);
function labels(){$('profile').textContent='Inicio · '+modes[prefs.mode];$('view').textContent=prefs.full?'Pantalla completa':'Modo navegador';}
function stop(){if(timer!==null){clearTimeout(timer);timer=null;say('Inicio automático cancelado. Elige una opción.');}}
function cancelNetwork(){if(request){const old=request;request=null;old.abort();}}
function home(){
 stop();cancelNetwork();const previous=active;active='';panel.hidden=true;panel.textContent='';menu.hidden=false;labels();
 say('Elige una opción y pulsa OK.');$(previous||'open').focus();
}
function launch(url,full){
 stop();if(pending||Date.now()-lastOK<1000)return;
 if(typeof window.PalmServiceBridge!=='function'){last='Interfaz de webOS no disponible';say(last);return;}
 const id=++seq,t=Date.now();pending=true;attempts++;say('Abriendo Chromium…');
 function finish(s,ok){
  if(id!==seq||!pending)return;
  clearTimeout(wait);pending=false;bridge=null;if(ok)lastOK=Date.now();
  last=s+' · '+(Date.now()-t)+' ms';say(last);
 }
 const wait=setTimeout(()=>finish('Sin respuesta de webOS. Pulsa de nuevo para reintentar.'),10000);
 try{
  bridge=new window.PalmServiceBridge();
  bridge.onservicecallback=raw=>{
   try{const r=JSON.parse(raw);if(r.returnValue===true)finish('webOS aceptó la apertura',true);
   else finish('Comprueba la instalación de Chromium. Código '+String(r.errorCode||'desconocido').slice(0,40));}
   catch(e){finish('Respuesta de webOS no válida. Vuelve a intentarlo.');}
  };
  bridge.call('luna://com.webos.applicationManager/launch',JSON.stringify({id:browser,params:url?{target:url,fullscreen:full}:{}}));
 }catch(e){finish('Error al abrir Chromium. Vuelve a intentarlo.');}
}
function start(){
 home();if(!prefs.mode||document.hidden)return;
 const end=Date.now()+(prefs.mode===1?prefs.delay:2)*1000;
 function step(){
  timer=null;if(document.hidden||active)return;
  const left=Math.ceil((end-Date.now())/1000);
  if(left<=0){launch(portal,prefs.full);return;}
  say('Apertura en '+left+' s · Pulsa el botón rojo para quedarte en el menú.');
  timer=setTimeout(step,250);
 }
 step();
}
function node(tag,text){const n=document.createElement(tag);n.textContent=text;panel.appendChild(n);return n;}
function action(title,fn){const n=node('button',title);n.onclick=fn;return n;}
function save(p){prefs=p;labels();say(write('start51',prefs)?'Guardado para el próximo inicio.':'Sin almacenamiento. Cambio temporal.');}
function query(path,out,done){
 cancelNetwork();const x=request=new XMLHttpRequest();out.textContent='Comprobando…';
 function fail(){if(request!==x)return;request=null;out.textContent='No se pudo consultar GitHub. Comprueba la red o inténtalo más tarde.';}
 x.onerror=x.ontimeout=fail;
 x.onload=()=>{if(request!==x)return;if(x.status!==200)return fail();
  try{done(JSON.parse(x.responseText));request=null;}catch(e){fail();}
 };
 try{x.open('GET',root+path+'?t='+Date.now());x.timeout=8000;x.send();}catch(e){fail();}
}
function show(id){
 stop();cancelNetwork();active=id;menu.hidden=true;panel.hidden=false;panel.textContent='';panel.scrollTop=0;say('Pulsa Volver para regresar al menú.');
 node('h2',$(id).firstChild.textContent);
 if(id==='prefs'){
  const mode=action('',()=>{save({...prefs,mode:(prefs.mode+1)%3});paint();});
  const delay=action('',()=>{save({...prefs,delay:prefs.delay===15?5:prefs.delay+5});paint();});
  const view=action('',()=>{save({...prefs,full:!prefs.full});paint();});
  const hint=node('p','');
  function paint(){
   mode.textContent='Inicio · '+modes[prefs.mode];delay.textContent='Espera · '+prefs.delay+' s';delay.hidden=prefs.mode!==1;
   view.textContent=prefs.full?'Pantalla completa':'Modo navegador';
   hint.textContent=['El menú espera hasta que elijas una opción.','El botón rojo cancela la cuenta atrás.','Tienes 2 segundos para cancelar con el botón rojo.'][prefs.mode];
  }
  paint();action('Restablecer ajustes',()=>{save(defaults);paint();mode.focus();});
 }else if(id==='fav'){
  node('p','Pega un enlace HTTPS y pulsa Añadir. Si ThinQ ya está abierto, prueba Reactivar teclado.');
  const input=node('input','');
  input.type='text';input.autocomplete='off';input.spellcheck=false;input.setAttribute('autocapitalize','none');
  // A new native focus event can let the system IME reconnect to a mobile remote.
  function reactivate(){
   const value=input.value||'';
   const from=input.selectionStart,to=input.selectionEnd;
   if(document.activeElement===input)input.blur();
   input.focus();
   if(value && from!=null && to!=null)input.setSelectionRange(from,to);
   say('Campo activo. Comprueba el teclado en LG ThinQ.');
  }
  input.onkeydown=e=>{
   if(e.keyCode!==13||e.isComposing)return;
   e.preventDefault();e.stopPropagation();
   if((input.value||'').trim())add.focus();else reactivate();
  };
  input.placeholder='https://…';input.setAttribute('aria-label','Dirección de la página');input.maxLength=1024;
  const add=action('Añadir',()=>{
   const u=clean(input.value.trim());if(!u||favorites.includes(u)||favorites.length>=12){say('Comprueba la dirección, los duplicados y el límite de 12.');return;}
   favorites.push(u);const ok=write('favorites51',favorites);show(id);say(ok?'Página guardada.':'Solo se conservará durante esta sesión.');
  });
  action('Reactivar teclado',reactivate);
  favorites.forEach((url,i)=>{
   const row=node('div','');row.appendChild(action((i+1)+' · '+url.slice(8,50),()=>launch(url,prefs.full)));
   row.appendChild(action('Quitar',()=>{favorites.splice(i,1);const ok=write('favorites51',favorites);show(id);if(!ok)say('Cambio temporal.');}));
  });
 }else if(id==='net'){
  const out=node('p','');out.setAttribute('role','status');
  node('p','La prueba de velocidad se abre en Chromium y consume datos.');
  action('Medir velocidad en Fast.com',()=>launch('https://fast.com/es/',false));
  let checks=0;
  function check(){
   const n=++checks;
   query('repo.json',out,r=>{
    if(!Array.isArray(r.packages))throw Error();
    out.textContent='Comprobación '+n+' · Conexión con el catálogo confirmada a las '+new Date().toTimeString().slice(0,8);
   });
  }
  action('Repetir comprobación del catálogo',check);check();
 }else if(id==='update'){
  const out=node('p','');const check=()=>query('com.local.epicplus.tv.manifest.json',out,r=>{
   if(r.id!=='com.local.epicplus.tv'||!/^\d+\.\d+\.\d+$/.test(r.version))throw Error();
   const parts=r.version.split('.').map(Number),here=version.split('.').map(Number),i=parts.findIndex((v,j)=>v!==here[j]);
   out.textContent='Instalada '+version+' · Catálogo '+r.version+'. '+(i>=0&&parts[i]>here[i]?'Actualiza desde Homebrew Channel.':'No se detectan versiones posteriores.');
  });action('Volver a consultar',check);check();
 }else if(id==='diag'){
  node('p','Interfaz de webOS · '+(typeof window.PalmServiceBridge==='function'?'Disponible':'No disponible'));
  node('p','Aperturas solicitadas · '+attempts+' — '+last);
  node('p','El resultado indica si webOS aceptó la solicitud. La reproducción depende del portal.');
  node('p','TV Tools · Resolución Auto o 1080p, máximo 3 pestañas y modo Lite en Auto.');
 }else{
  node('p','Epic+ TV (web) '+version+' · '+innerWidth+' × '+innerHeight+' píxeles de interfaz · '+navigator.language);
  const v=document.createElement('video');node('p','Motor del lanzador · MSE '+(window.MediaSource?'disponible':'no detectado')+' · MP4 H.264 '+(v.canPlayType('video/mp4; codecs="avc1.42E01E"')?'compatible según el navegador':'sin confirmar'));
  node('p','La barra de navegación depende del estado de Chromium. Usa el botón azul para abrir Configuración.');
 }
 action('Volver',home);panel.querySelector(id==='fav'?'input':'button').focus();
}
$('open').onclick=()=>launch(portal,prefs.full);$('browser').onclick=()=>launch(portal,false);
['fav','prefs','diag','update','info','net'].forEach(id=>$(id).onclick=()=>show(id));
['mousedown','pointerdown','touchstart','wheel','click'].forEach(k=>document.addEventListener(k,stop,true));

document.addEventListener('keydown',e=>{
 const k=e.keyCode;
 if([13,27,37,38,39,40,403,404,405,406,461].includes(k))stop();
 if(k===403||((k===461||k===27)&&active)){e.preventDefault();home();return;}
 if(k===404||k===405||k===406){e.preventDefault();if(k===404)launch(portal,prefs.full);else show(k===405?'fav':'prefs');return;}
 if(![37,38,39,40].includes(k))return;
 if(e.target.tagName==='INPUT'&&(k===37||k===39))return;
 e.preventDefault();const controls=Array.from((active?panel:menu).querySelectorAll('button,input')).filter(n=>!n.hidden);
 const i=controls.indexOf(document.activeElement),step=k===37?-1:k===39?1:(k===38?-1:1)*(active?1:2);
 const next=(!active&&Math.abs(step)===1)?i-i%2+(i%2+step+2)%2:(i+step+controls.length)%controls.length; controls[next].focus();
});
// webOS may deliver relaunch before the launcher becomes visible.
let needsStart=true, returning=false, leftForBrowser=false;
function foreground(){
 if(document.hidden)return;
 clock();
 if(needsStart){needsStart=false;returning=false;start();}
 else if(returning){returning=false;home();}
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  stop();cancelNetwork();returning=true;
  leftForBrowser=pending||Date.now()-lastOK<1500;
  if(!leftForBrowser)needsStart=true;
  // A return from Chromium alone must not trigger an automatic reopening loop.
  if(pending){seq++;pending=false;bridge=null;last='El lanzador pasó a segundo plano';}
 }else foreground();
});
document.addEventListener('webOSRelaunch',()=>{needsStart=true;foreground();});
document.addEventListener('webOSLaunch',foreground);
foreground();
}());
