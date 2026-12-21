const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/app.js','utf8'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const catalog=JSON.parse(fs.readFileSync(__dirname+'/../repo.json','utf8'));
const browserEntry=catalog.packages.find(p=>p.id==='com.local.khronlive');
assert(browserEntry);
const browserManifestPath=browserEntry.manifestUrl.split('/').pop();
const browserManifest=JSON.parse(fs.readFileSync(__dirname+'/../'+browserManifestPath,'utf8'));
assert.equal(browserManifest.id,'com.local.khronlive');assert.match(browserManifest.version,/^\d+\.\d+\.\d+$/);
const storage=new Map();
function boot(hidden=false,offline=false){
 const events={},els={},calls=[],timers=new Map();let now=50000,num=0;
 const doc={hidden,addEventListener:(k,f)=>events[k]=f,getElementById:id=>els[id],createElement:tag=>new Element(tag)};
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.firstChild={textContent:tag};}
  set textContent(s){this.txt=s;for(const child of this.children)child.parentNode=null;this.children=[]}get textContent(){return this.txt}
  appendChild(n){if(n.parentNode)n.parentNode.children=n.parentNode.children.filter(c=>c!==n);n.parentNode=this;this.children.push(n);return n}
  setAttribute(){}
  querySelectorAll(){return this.children.flatMap(n=>[...(['BUTTON','INPUT'].includes(n.tagName)?[n]:[]),...n.querySelectorAll()])}
  querySelector(tag){return this.querySelectorAll().find(n=>n.tagName===tag.toUpperCase())}
  blur(){doc.activeElement=null}
  setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end}
  focus(){doc.activeElement=this;this.focusCount=(this.focusCount||0)+1}
  canPlayType(){return 'maybe'}
 }
 for(const [,tag,id] of html.matchAll(/<(\w+) id="(\w+)"/g))els[id]=new Element(tag);
 for(const e of Object.values(els).filter(e=>e.tagName==='BUTTON'))els.menu.appendChild(e);
 const ctx={document:doc,window:{PalmServiceBridge:function(){this.call=(uri,body)=>calls.push({body:JSON.parse(body),reply:this.onservicecallback})}},URL,innerWidth:1920,innerHeight:1080,navigator:{language:'es'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>now},Date:class extends Date{static now(){return now}},setInterval(){},setTimeout(f,d){timers.set(++num,{f,at:now+d});return num},clearTimeout:id=>timers.delete(id),XMLHttpRequest:class{open(_,url){this.url=url}abort(){}send(){if(offline)return this.onerror();this.status=200;this.responseText=fs.readFileSync(__dirname+'/../'+this.url.split('?')[0].split('/').pop(),'utf8');this.onload()}}};
 vm.runInNewContext(src,ctx);
 function tick(d){let end=now+d;for(;;){let item=[...timers].sort((a,b)=>a[1].at-b[1].at).find(([,e])=>e.at<=end);if(!item)break;timers.delete(item[0]);now=item[1].at;item[1].f()}now=end}
 return {timers,ctx,els,events,calls,doc,tick,key:k=>events.keydown({keyCode:k,target:doc.activeElement,preventDefault(){}}),btn:i=>els.panel.querySelectorAll()[i].onclick()};
}
let h=boot();assert(html.includes('<span>0.6.4</span>'));h.doc.activeElement=null;h.key(37);assert.equal(h.doc.activeElement,h.els.open);h.tick(60000);assert.equal(h.calls.length,0);h.key(40);h.key(40);assert.equal(h.doc.activeElement,h.els.prefs);
h.els.prefs.onclick();h.btn(0);
for(let delay of [5,10,15]){
 h=boot();h.tick(delay*1000-1);assert.equal(h.calls.length,0);h.key(39);h.tick(30000);assert.equal(h.calls.length,0);
 h=boot();h.tick(delay*1000);assert.equal(h.calls.length,1);assert.equal(h.calls[0].body.params.fullscreen,true);assert.equal(h.calls[0].body.id,'com.local.khronlive');
 h=boot();h.els.prefs.onclick();h.btn(1);
}
h.btn(0);h=boot();h.tick(2000);assert.equal(h.calls.length,1);
h=boot();h.key(406);h.btn(0);h=boot();h.tick(30000);assert.equal(h.calls.length,0);
for(let id of ['info','diag','net','update','fav','prefs']){h.els[id].onclick();assert.equal(h.els.panel.hidden,false);h.key(403)}
assert.equal(h.els.resume,undefined);
h.els.open.onclick();h.els.browser.onclick();assert.equal(h.calls.length,1);h.tick(10000);h.els.browser.onclick();assert.equal(h.calls[1].body.params.fullscreen,false);
h.calls[0].reply('{"returnValue":true}');h.calls[1].reply('{"returnValue":false}');h.els.open.onclick();assert.equal(h.calls.length,3);
function visible(h,v){h.doc.hidden=!v;h.events.visibilitychange()}
for(const delay of [0,2,5,10,15]){
 storage.set('start51',JSON.stringify({mode:delay===0?0:delay===2?2:1,delay:delay<5?5:delay,full:true}));
 for(const order of ['hidden','relaunch','both','late','visibility']){
  h=boot(order==='hidden');
  if(order!=='hidden')h.key(39);
  if(order!=='relaunch')visible(h,false);
  if(order==='both'||order==='relaunch')h.events.webOSRelaunch();
  if(order!=='relaunch'){h.tick(22000);assert.equal(h.calls.length,0);visible(h,true)}
  if(order==='late')h.events.webOSRelaunch();
  h.events.webOSLaunch();h.tick(delay?delay*1000-1:20000);assert.equal(h.calls.length,0);
  h.tick(2);assert.equal(h.calls.length,delay?1:0);
  if(delay){visible(h,false);visible(h,true);h.tick(22000);assert.equal(h.calls.length,1)}
 }
}
// Slow transition after accepted launch must not re-arm automatic startup.
storage.set('start51',JSON.stringify({mode:2,delay:5,full:true}));
h=boot();h.tick(2000);h.calls[0].reply('{"returnValue":true}');
h.tick(3000);visible(h,false);visible(h,true);h.tick(22000);assert.equal(h.calls.length,1);
h.events.webOSRelaunch();h.tick(2000);assert.equal(h.calls.length,2);
storage.clear();h=boot();h.key(405);h.btn(0);
const field=h.doc.activeElement;assert.equal(field.tagName,'INPUT');
field.value='https://example.org/';field.oninput();h.key(461);h.btn(0);
const fresh=h.doc.activeElement;assert.notEqual(fresh,field);assert.equal(fresh.value,field.value);
for(const bad of ['javascript:x','http://example.org','https:///x','https://x:y@host/','https://example.org/'+'a'.repeat(1025)]){
 fresh.value=bad;h.btn(1);assert(!storage.has('favorites51'));
}
fresh.value=field.value;fresh.onkeydown({keyCode:13,preventDefault(){},stopPropagation(){}});
assert.equal(h.doc.activeElement.textContent,'Guardar');h.btn(1);
assert.deepEqual(JSON.parse(storage.get('favorites51')),['https://example.org/']);
h.btn(0);h.doc.activeElement.value='https://EXAMPLE.org';h.btn(1);assert.match(h.els.status.textContent,/Ya tienes/);h.btn(2);
h.btn(2);assert.equal(JSON.parse(storage.get('favorites51')).length,1);h.btn(2);assert.equal(storage.get('favorites51'),'[]');
assert(!/flecha|Reactivar teclado/i.test(src+html));
h.key(403);h.els.net.onclick();assert.match(h.els.panel.children[1].textContent,/Comprobación 1/);h.btn(1);assert.match(h.els.panel.children[1].textContent,/Comprobación 2/);h.btn(0);assert.equal(h.calls[0].body.params.target,'https://fast.com/es/');
visible(h,false);assert.equal(h.timers.size,0);
h=boot();h.els.update.onclick();assert.match(h.els.panel.children[1].textContent,/Catálogo 0\.6\.4/);assert(h.els.panel.children[1].textContent.includes('Epic Live en catálogo: '+browserManifest.version));
h=boot();
const XHR=h.ctx.XMLHttpRequest;
h.ctx.XMLHttpRequest=class extends XHR{send(){if(this.url.includes(browserManifestPath))return this.onerror();super.send()}};
h.els.update.onclick();assert.match(h.els.panel.children[1].textContent,/Lanzador instalado 0\.6\.4/);assert.match(h.els.panel.children[1].textContent,/Epic Live: no se pudo consultar/);
h=boot();h.ctx.XMLHttpRequest=class{constructor(){throw Error()}};h.els.update.onclick();assert.match(h.els.panel.children[1].textContent,/No se pudo consultar/);
h=boot(false,true);for(const id of ['net','update']){h.els[id].onclick();assert.match(h.els.panel.children[1].textContent,/No se pudo/)}
h=boot();delete h.ctx.window.PalmServiceBridge;h.key(404);assert.match(h.els.status.textContent,/no disponible/);
h=boot();h.key(404);h.calls[0].reply('oops');assert.match(h.els.status.textContent,/no válida/);
h=boot();h.ctx.localStorage.setItem=()=>{throw Error()};h.key(406);h.btn(0);assert.match(h.els.status.textContent,/temporal/);
storage.set('favorites51',JSON.stringify(Array.from({length:12},(_,i)=>'https://example.org/'+i)));
h=boot();h.key(405);h.btn(0);assert.match(h.els.status.textContent,/Quita/);h.btn(1);assert.equal(h.calls[0].body.params.target,'https://example.org/0');
// Accepted handoff and a held Green button: repeat cannot make a second Luna call.
storage.clear();h=boot();h.key(404);h.calls[0].reply('{"returnValue":true}');h.tick(1500);
let suppressed=0;h.events.keydown({keyCode:404,repeat:true,target:h.doc.activeElement,preventDefault(){suppressed++}});
assert.equal(suppressed,1);assert.equal(h.calls.length,1);
visible(h,false);visible(h,true);h.tick(2000);h.ctx.Date.now=()=>40000;h.key(404);assert.equal(h.calls.length,2);
h=boot();h.els.update.onclick();assert.match(h.els.panel.children[1].textContent,/versión instalada no comprobada/);assert.match(h.els.panel.children[1].textContent,/Si hay una actualización/);
h.events.keydown({keyCode:13,repeat:true,target:h.doc.activeElement,preventDefault(){suppressed++}});assert.equal(suppressed,2);
storage.set('start51',JSON.stringify({mode:1,delay:5,full:true}));h=boot();h.ctx.Date.now=()=>1;h.tick(4999);assert.equal(h.calls.length,0);h.tick(1);assert.equal(h.calls.length,1);
assert(!src.includes('io.github.sarahahzub.chromium'));
storage.clear();
storage.set('start51',JSON.stringify({mode:1,delay:15,full:"invalid"}));h=boot();assert.equal(h.els.profile.textContent,'Inicio · Cuenta atrás');h.tick(14999);assert.equal(h.calls.length,0);h.tick(1);assert.equal(h.calls.length,1);assert.equal(h.calls[0].body.params.fullscreen,true);
storage.set('start51',JSON.stringify({mode:9,delay:10,full:false}));h=boot();assert.equal(h.els.profile.textContent,'Inicio · Manual');assert.equal(h.els.view.textContent,'Modo navegador');h.els.prefs.onclick();assert.equal(h.els.panel.querySelectorAll()[1].textContent,'Espera · 10 s');
storage.clear();h=boot();h.els.open.onclick();h.calls[0].reply('{"returnValue":true}');h.tick(1500);h.els.open.onclick();assert.equal(h.calls.length,1);h.tick(8499);h.els.browser.onclick();assert.equal(h.calls.length,1);h.tick(1);h.els.browser.onclick();assert.equal(h.calls.length,2);
h=boot();h.els.open.onclick();h.calls[0].reply('{"returnValue":true}');h.tick(1500);visible(h,false);visible(h,true);h.els.open.onclick();assert.equal(h.calls.length,2);
console.log('PASS partial preference repair, real nested DOM ordering and bounded accepted handoff guard');
console.log('PASS Epic Live launcher, timers, lifecycle, controls, favorites, draft, catalog, connection, failures');
