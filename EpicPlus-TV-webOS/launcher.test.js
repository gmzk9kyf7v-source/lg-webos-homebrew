const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/app.js','utf8'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const storage=new Map();
function boot(){
 const events={},els={},calls=[],timers=new Map();let now=50000,num=0;
 const doc={addEventListener:(k,f)=>events[k]=f,getElementById:id=>els[id],createElement:tag=>new Element(tag)};
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.firstChild={textContent:tag};}
  set textContent(s){this.txt=s;this.children=[]}get textContent(){return this.txt}
  appendChild(n){this.children.push(n)}
  setAttribute(){}
  querySelectorAll(){return this.children.filter(n=>['BUTTON','INPUT'].includes(n.tagName))}
  querySelector(){return this.querySelectorAll()[0]}
  focus(){doc.activeElement=this}
  canPlayType(){return 'maybe'}
 }
 for(const [,tag,id] of html.matchAll(/<(\w+) id="(\w+)"/g))els[id]=new Element(tag);
 els.menu.children=Object.values(els).filter(e=>e.tagName==='BUTTON');
 const ctx={document:doc,window:{PalmServiceBridge:function(){this.call=(uri,body)=>calls.push({body:JSON.parse(body),reply:this.onservicecallback})}},URL,innerWidth:1920,innerHeight:1080,navigator:{language:'es'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Date:class extends Date{static now(){return now}},setInterval(){},setTimeout(f,d){timers.set(++num,{f,at:now+d});return num},clearTimeout:id=>timers.delete(id),XMLHttpRequest:class{open(){}send(){this.status=200;this.responseText='{"packages":[],"id":"com.local.epicplus.tv","version":"0.5.2"}';this.onload()}}};
 vm.runInNewContext(src,ctx);
 function tick(d){let end=now+d;for(;;){let item=[...timers].find(([,e])=>e.at<=end);if(!item)break;timers.delete(item[0]);now=item[1].at;item[1].f()}now=end}
 return {els,events,calls,doc,tick,key:k=>events.keydown({keyCode:k,target:doc.activeElement,preventDefault(){}}),btn:i=>els.panel.querySelectorAll()[i].onclick()};
}
let h=boot();h.tick(60000);assert.equal(h.calls.length,0);h.key(40);h.key(37);assert.equal(h.doc.activeElement,h.els.prefs);
h.els.prefs.onclick();h.btn(0);
for(let delay of [5,10,15]){
 h=boot();h.tick(delay*1000-1);assert.equal(h.calls.length,0);h.key(39);h.tick(30000);assert.equal(h.calls.length,0);
 h=boot();h.tick(delay*1000);assert.equal(h.calls.length,1);assert.equal(h.calls[0].body.params.fullscreen,true);
 h=boot();h.els.prefs.onclick();h.btn(1);
}
h.btn(0);h=boot();h.tick(2000);assert.equal(h.calls.length,1);
h=boot();h.key(406);h.btn(0);h=boot();h.tick(30000);assert.equal(h.calls.length,0);
for(let id of ['info','diag','net','update','fav','prefs']){h.els[id].onclick();assert.equal(h.els.panel.hidden,false);h.key(403)}
h.els.open.onclick();h.els.resume.onclick();assert.equal(h.calls.length,1);h.tick(10000);h.els.resume.onclick();assert.deepEqual(h.calls[1].body.params,{});h.calls[0].reply('{"returnValue":true}');h.calls[1].reply('{"returnValue":false}');h.els.browser.onclick();assert.equal(h.calls[2].body.params.fullscreen,false);
console.log('PASS manual, timer, interruption, saved settings, rapid, remote keys, panels, retry, duplicate, stale callback and requests')
