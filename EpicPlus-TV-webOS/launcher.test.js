const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/app.js','utf8'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const storage=new Map();
function boot(hidden=false){
 const events={},els={},calls=[],timers=new Map();let now=50000,num=0;
 const doc={hidden,addEventListener:(k,f)=>events[k]=f,getElementById:id=>els[id],createElement:tag=>new Element(tag)};
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.firstChild={textContent:tag};}
  set textContent(s){this.txt=s;this.children=[]}get textContent(){return this.txt}
  appendChild(n){this.children.push(n)}
  setAttribute(){}
  querySelectorAll(){return this.children.filter(n=>['BUTTON','INPUT'].includes(n.tagName))}
  querySelector(tag){return this.querySelectorAll().find(n=>n.tagName===tag.toUpperCase())}
  blur(){doc.activeElement=null}
  setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end}
  focus(){doc.activeElement=this;this.focusCount=(this.focusCount||0)+1}
  canPlayType(){return 'maybe'}
 }
 for(const [,tag,id] of html.matchAll(/<(\w+) id="(\w+)"/g))els[id]=new Element(tag);
 els.menu.children=Object.values(els).filter(e=>e.tagName==='BUTTON');
 const ctx={document:doc,window:{PalmServiceBridge:function(){this.call=(uri,body)=>calls.push({body:JSON.parse(body),reply:this.onservicecallback})}},URL,innerWidth:1920,innerHeight:1080,navigator:{language:'es'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Date:class extends Date{static now(){return now}},setInterval(){},setTimeout(f,d){timers.set(++num,{f,at:now+d});return num},clearTimeout:id=>timers.delete(id),XMLHttpRequest:class{open(){}send(){this.status=200;this.responseText='{"packages":[],"id":"com.local.epicplus.tv","version":"0.5.2"}';this.onload()}}};
 vm.runInNewContext(src,ctx);
 function tick(d){let end=now+d;for(;;){let item=[...timers].find(([,e])=>e.at<=end);if(!item)break;timers.delete(item[0]);now=item[1].at;item[1].f()}now=end}
 return {els,events,calls,doc,tick,key:k=>events.keydown({keyCode:k,target:doc.activeElement,preventDefault(){}}),btn:i=>els.panel.querySelectorAll()[i].onclick()};
}
let h=boot();h.tick(60000);assert.equal(h.calls.length,0);h.key(40);h.key(40);assert.equal(h.doc.activeElement,h.els.prefs);
h.els.prefs.onclick();h.btn(0);
for(let delay of [5,10,15]){
 h=boot();h.tick(delay*1000-1);assert.equal(h.calls.length,0);h.key(39);h.tick(30000);assert.equal(h.calls.length,0);
 h=boot();h.tick(delay*1000);assert.equal(h.calls.length,1);assert.equal(h.calls[0].body.params.fullscreen,true);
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
h=boot();h.els.fav.onclick();assert.equal(h.doc.activeElement.tagName,'INPUT');
const field=h.doc.activeElement;
field.onkeydown({keyCode:13,preventDefault(){},stopPropagation(){}});
assert.equal(field.focusCount,2);
field.value='https://example.org/';field.selectionStart=2;field.selectionEnd=6;
h.els.panel.querySelectorAll()[2].focus();h.btn(2);
assert.equal(h.doc.activeElement,field);assert.equal(field.focusCount,3);
assert.equal(field.value,'https://example.org/');assert.equal(field.selectionEnd,6);
assert(!/flecha/i.test(src+html));h.btn(1);assert.deepEqual(JSON.parse(storage.get('favorites51')),['https://example.org/']);
h.key(403);h.els.net.onclick();assert.match(h.els.panel.children[1].textContent,/Comprobación 1/);h.btn(1);assert.match(h.els.panel.children[1].textContent,/Comprobación 2/);h.btn(0);assert.equal(h.calls[0].body.params.target,'https://fast.com/es/');
console.log('PASS manual, rapid, 5/10/15, visibility, relaunch, duplicate protection, retry, focus, URL storage and network controls');
