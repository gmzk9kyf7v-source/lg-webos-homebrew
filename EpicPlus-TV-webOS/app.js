(function(){
'use strict';
const $=id=>document.getElementById(id), menu=$('menu'),panel=$('panel');
const portal='https://epictvparaiphone.top/iphone/', browser='com.local.khronlive';
const version='0.6.4',root='https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/';
const defaults={mode:0,delay:5,full:true}, modes=['Manual','Cuenta atrás','Rápido'];
let active='',pending=false,seq=0,bridge=null,request=null,timer=null,attempts=0,last='Sin intentos',lastOK=null,acceptedHandoff=false;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch(e){return fallback;}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch(e){return false;}}
let prefs=read('start51',defaults), favorites=read('favorites51',[]);
// Repair only the damaged preference, retaining the other valid choices.
prefs={...(prefs&&typeof prefs==='object'&&!Array.isArray(prefs)?prefs:{}),
 mode:[0,1,2].includes(prefs.mode)?prefs.mode:defaults.mode,
 delay:[5,10,15].includes(prefs.delay)?prefs.delay:defaults.delay,
 full:typeof prefs.full==='boolean'?prefs.full:defaults.full};
function clean(value){
 if(!/^https:\/\/[^/\\?#]/i.test(value)||/[\s\\\x00-\x1f]/.test(value))return '';
 try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=1024)return u.href;}catch(e){}
 return '';
}
if(!Array.isArray(favorites))favorites=[];
favorites=Array.from(new Set(favorites.filter(x=>typeof x==='string').map(clean).filter(Boolean))).slice(0,12);
// Monotonic time for durations and cooldowns, independent of TV clock corrections.
let lastTime=0,wallTime=Date.now();
function elapsedNow(){
 if(typeof performance!=="undefined"&&typeof performance.now==="function")return performance.now();
 const n=Date.now();lastTime+=Math.max(0,n-wallTime);wallTime=n;return lastTime;
}
function say(s){$('status').textContent=s;}
function clock(){const d=new Date();$('clock').textContent=d.toLocaleDateString('es-ES')+'   ·   '+d.toTimeString().slice(0,5);}
let minute=null,wait=null,draft='',editing=false;
function refreshClock(){
 clearTimeout(minute);clock();
 minute=setTimeout(refreshClock,60000-Date.now()%60000);
}
function labels(){$('profile').textContent='Inicio · '+modes[prefs.mode];$('view').textContent=prefs.full?'Pantalla completa':'Modo navegador';}
function stop(){if(timer!==null){clearTimeout(timer);timer=null;say('Inicio automático cancelado. Elige una opción.');}}
function cancelNetwork(){if(request){const old=request;request=null;try{old.abort();}catch(e){}}}
function home(){
 stop();cancelNetwork();const previous=active;active='';panel.hidden=true;panel.textContent='';menu.hidden=false;labels();
 say('Elige una opción y pulsa OK.');$(previous||'open').focus();
}
function launch(url,full){
 stop();const since=lastOK===null?Infinity:elapsedNow()-lastOK;
 // webOS may accept a launch well before changing visibility. Bound the guard
 // so a user can retry if the accepted handoff never actually takes place.
 if(pending||since<1000||(acceptedHandoff&&since<10000))return;
 if(typeof window.PalmServiceBridge!=='function'){last='Interfaz de webOS no disponible';say(last);return;}
 const id=++seq,t=elapsedNow();acceptedHandoff=false;pending=true;attempts++;say('Abriendo Epic Live…');
 function finish(s,ok){
  if(id!==seq||!pending)return;
  clearTimeout(wait);pending=false;bridge=null;if(ok){lastOK=elapsedNow();acceptedHandoff=true;}
  last=s+' · '+Math.round(elapsedNow()-t)+' ms';say(last);
 }
 wait=setTimeout(()=>finish('Sin respuesta de webOS. Pulsa de nuevo para reintentar.'),10000);
 try{
  bridge=new window.PalmServiceBridge();
  bridge.onservicecallback=raw=>{
   try{const r=JSON.parse(raw);if(r.returnValue===true)finish('webOS aceptó la apertura',true);
   else finish('Comprueba la instalación de Epic Live. Código '+String(r.errorCode||'desconocido').slice(0,40));}
   catch(e){finish('Respuesta de webOS no válida. Vuelve a intentarlo.');}
  };
  bridge.call('luna://com.webos.applicationManager/launch',JSON.stringify({id:browser,params:url?{target:url,fullscreen:full}:{}}));
 }catch(e){finish('Error al abrir Epic Live. Vuelve a intentarlo.');}
}
function start(){
 home();if(!prefs.mode||document.hidden)return;
 const end=elapsedNow()+(prefs.mode===1?prefs.delay:2)*1000;
 function step(){
  timer=null;if(document.hidden||active)return;
  const left=Math.ceil((end-elapsedNow())/1000);
  if(left<=0){launch(portal,prefs.full);return;}
  say('Apertura en '+left+' s · Pulsa el botón rojo para quedarte en el menú.');
  timer=setTimeout(step,Math.max(1,end-elapsedNow()-(left-1)*1000));
 }
 step();
}
function node(tag,text){const n=document.createElement(tag);n.textContent=text;panel.appendChild(n);return n;}
function action(title,fn){const n=node('button',title);n.onclick=fn;return n;}
function save(p){prefs=p;labels();say(write('start51',prefs)?'Guardado para el próximo inicio.':'Sin almacenamiento. Cambio temporal.');}
function query(path,out,done,fallback=''){
 cancelNetwork();out.textContent='Comprobando…';
 const errorText='No se pudo consultar GitHub. Comprueba la red o inténtalo más tarde.';
 let x;try{x=request=new XMLHttpRequest();}catch(e){out.textContent=fallback||errorText;return;}
 function fail(){if(request!==x)return;request=null;out.textContent=fallback||errorText;}
 x.onerror=x.ontimeout=fail;
 x.onload=()=>{if(request!==x)return;if(x.status!==200)return fail();
  try{done(JSON.parse(x.responseText));if(request===x)request=null;}catch(e){fail();}
 };
 try{x.open('GET',root+path+'?t='+Date.now());x.timeout=8000;x.send();}catch(e){fail();}
}
function manifestPath(r,id='com.local.epicplus.tv'){
 const item=r.packages.find(p=>p.id===id);
 if(!item||typeof item.manifestUrl!=='string')throw Error();
 const path=item.manifestUrl.slice(root.length);
 if(item.manifestUrl!==root+path||
   path!==id+'.manifest.json'&&!new RegExp('^'+id.replace(/\./g,'\\.')+'_[0-9]+\\.[0-9]+\\.[0-9]+\\.manifest\\.json$').test(path))throw Error();
 return path;
}
function show(id,edit=false){
 editing=id==='fav'&&edit;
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
  if(editing){
   say('Pulsa Volver para conservar el borrador durante esta sesión.');
   node('p','Pega un enlace HTTPS y pulsa Guardar. Si el teclado del móvil no aparece, vuelve a abrir ThinQ con el campo seleccionado.');
   const input=node('input','');
   input.type='text';input.autocomplete='off';input.spellcheck=false;input.setAttribute('autocapitalize','none');
   input.placeholder='https://…';input.setAttribute('aria-label','Dirección de la página');
   input.value=draft;input.oninput=()=>{draft=input.value;};
   const add=action('Guardar',()=>{
    draft=input.value;
    const u=clean(draft.trim());
    if(!u){say('Usa un enlace HTTPS válido sin credenciales y de hasta 1024 caracteres.');input.focus();return;}
    if(favorites.includes(u)){say('Ya tienes ese enlace en Favoritos.');return;}
    if(favorites.length>=12){say('Quita un favorito antes de añadir otro.');return;}
    favorites.push(u);draft='';const ok=write('favorites51',favorites);show(id);
    say(ok?'Página guardada.':'Solo se conservará durante esta sesión.');
   });
   input.onkeydown=e=>{
    if(e.keyCode!==13||e.isComposing||!input.value.trim())return;
    if(e.repeat){e.preventDefault();e.stopPropagation();return;}
    e.preventDefault();e.stopPropagation();
    add.focus();
   };
   action('Descartar',()=>{draft='';show(id);});
   action('Volver a Favoritos',()=>show(id));input.focus();return;
  }
  node('p',favorites.length+' de 12 páginas guardadas. Abre ThinQ y selecciona el botón para escribir.');
  action(draft?'Continuar enlace':'Añadir enlace',()=>{
   if(favorites.length>=12){say('Quita un favorito antes de añadir otro.');return;}
   show(id,true);
  });
  favorites.forEach((url,i)=>{
   const row=node('div','');
   const label=url.slice(8).split(/[?#]/)[0];
   row.appendChild(action((i+1)+' · '+label.slice(0,44)+(label.length>44?'…':''),()=>launch(url,prefs.full)));
   const remove=action('Quitar',()=>{
    if(remove.textContent==='Quitar'){
     remove.textContent='Confirmar';say('Pulsa OK otra vez para quitar este favorito.');return;
    }
    favorites.splice(i,1);const ok=write('favorites51',favorites);show(id);say(ok?'Favorito eliminado.':'Cambio temporal.');
   });
   remove.onblur=()=>{remove.textContent='Quitar';};
   row.appendChild(remove);
  });
 }else if(id==='net'){
  const out=node('p','');out.setAttribute('role','status');
  node('p','La prueba de velocidad se abre en Epic Live y consume datos.');
  action('Medir velocidad en Fast.com',()=>launch('https://fast.com/es/',false));
  let checks=0;
  function check(){
   const n=++checks;
   query('repo.json',out,r=>{
    manifestPath(r);
    out.textContent='Comprobación '+n+' · Conexión con el catálogo confirmada a las '+new Date().toTimeString().slice(0,8);
   });
  }
  action('Repetir comprobación del catálogo',check);check();
 }else if(id==='update'){
  const out=node('p','');const check=()=>query('repo.json',out,catalog=>{
   const path=manifestPath(catalog);
   query(path,out,r=>{
   if(path.includes('_')&&path!=='com.local.epicplus.tv_'+r.version+'.manifest.json')throw Error();
   if(r.id!=='com.local.epicplus.tv'||!/^\d+\.\d+\.\d+$/.test(r.version))throw Error();
   const parts=r.version.split('.').map(Number),here=version.split('.').map(Number),i=parts.findIndex((v,j)=>v!==here[j]);
   const launchStatus='Lanzador instalado '+version+' · Catálogo '+r.version+'. '+(i>=0&&parts[i]>here[i]?'Actualiza desde Homebrew Channel.':'No se detectan versiones posteriores.');
   let browserPath;
   try{browserPath=manifestPath(catalog,browser);}catch(e){out.textContent=launchStatus+' Epic Live: no se pudo consultar.';return;}
   query(browserPath,out,b=>{
     if(b.id!==browser||!/^\d+\.\d+\.\d+$/.test(b.version)||
       (browserPath.includes('_')&&browserPath!==browser+'_'+b.version+'.manifest.json'))throw Error();
     out.textContent=launchStatus+' Epic Live en catálogo: '+b.version+' (versión instalada no comprobada). Si hay una actualización de Epic Live, instálala antes del lanzador.';
   },launchStatus+' Epic Live: no se pudo consultar.');
   });
  });action('Volver a consultar',check);check();
 }else if(id==='diag'){
  node('p','Interfaz de webOS · '+(typeof window.PalmServiceBridge==='function'?'Disponible':'No disponible'));
  node('p','Aperturas solicitadas · '+attempts+' — '+last);
  node('p','El resultado indica si webOS aceptó la solicitud. La reproducción depende del portal.');
  node('p','Para comprobar el vídeo y la memoria, abre Epic Live Tools dentro del navegador.');
 }else{
  node('p','Epic+ TV (web) '+version+' · '+innerWidth+' × '+innerHeight+' píxeles de interfaz · '+navigator.language);
  node('p','El lanzador no reproduce vídeo ni utiliza un motor multimedia propio.');
  node('p','La barra de navegación depende del estado de Epic Live. Usa el botón azul para abrir Configuración.');
 }
 action('Volver',home);panel.querySelector('button').focus();
}
$('open').onclick=()=>launch(portal,prefs.full);$('browser').onclick=()=>launch(portal,false);
['fav','prefs','diag','update','info','net'].forEach(id=>$(id).onclick=()=>show(id));
['mousedown','pointerdown','touchstart','wheel','click'].forEach(k=>document.addEventListener(k,stop,true));

document.addEventListener('keydown',e=>{
 const k=e.keyCode;
 if([13,27,37,38,39,40,403,404,405,406,461].includes(k))stop();
 if(e.repeat&&(k===404||(k===13&&(!e.target||e.target.tagName!=="INPUT")))){e.preventDefault();return;}
 if((k===461||k===27)&&active==='fav'&&editing){e.preventDefault();show('fav');return;}
 if(k===403||((k===461||k===27)&&active)){e.preventDefault();home();return;}
 if(k===405&&active==='fav'&&editing){e.preventDefault();show('fav');return;}
 if(k===404||k===405||k===406){e.preventDefault();if(k===404)launch(portal,prefs.full);else show(k===405?'fav':'prefs');return;}
 if(![37,38,39,40].includes(k))return;
 if(e.target&&e.target.tagName==='INPUT'&&(k===37||k===39))return;
 e.preventDefault();const controls=Array.from((active?panel:menu).querySelectorAll('button,input')).filter(n=>!n.hidden);
 if(!controls.length)return;
 const i=controls.indexOf(document.activeElement);if(i<0){controls[0].focus();return;}
 const step=k===37?-1:k===39?1:(k===38?-1:1)*(active?1:2);
 const next=(!active&&Math.abs(step)===1)?i-i%2+(i%2+step+2)%2:(i+step+controls.length)%controls.length; (controls[next]||controls[0]).focus();
});
// webOS may deliver relaunch before the launcher becomes visible.
let needsStart=true, returning=false;
function foreground(){
 if(document.hidden)return;
 refreshClock();
 if(needsStart){needsStart=false;returning=false;start();}
 else if(returning){returning=false;home();}
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  clearTimeout(minute);clearTimeout(wait);stop();cancelNetwork();returning=true;
  const leftForBrowser=pending||acceptedHandoff;
  acceptedHandoff=false;
  if(!leftForBrowser)needsStart=true;
  // A return from Epic Live alone must not trigger an automatic reopening loop.
  if(pending){seq++;pending=false;bridge=null;last='El lanzador pasó a segundo plano';}
 }else foreground();
});
document.addEventListener('webOSRelaunch',()=>{acceptedHandoff=false;needsStart=true;foreground();});
document.addEventListener('webOSLaunch',foreground);
foreground();
}());
