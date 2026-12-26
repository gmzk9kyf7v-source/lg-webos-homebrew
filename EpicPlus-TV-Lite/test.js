'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const root=__dirname,info=JSON.parse(fs.readFileSync(path.join(root,'appinfo.json'))),ua=info.vendorExtension.userAgent;
const script=fs.readFileSync(path.join(root,'webOSUserScripts/userScript.js'),'utf8'),boot=fs.readFileSync(path.join(root,'app.js'),'utf8');
let count=0;
function check(name,fn){fn();count++;console.log('PASS '+name);}
function target(){
 const events={};
 return {events,addEventListener(k,f){(events[k]??=[]).push(f);},dispatch(k,e={}){for(const f of events[k]||[]) f(e);}};
}
function element(text='',classes=''){
 const values={};
 return Object.assign(target(),{nodeType:1,textContent:text,classes,hidden:false,isConnected:true,
  style:{getPropertyValue:k=>values[k]?.v||'',getPropertyPriority:k=>values[k]?.p||'',setProperty(k,v,p){values[k]={v,p};},removeProperty(k){delete values[k];}},
  matches(s){return s==='.velo.centro.bloqueo'&&this.classes==='velo centro bloqueo';},closest(s){return this.matches(s)?this:null;},remove(){this.isConnected=false;},focus(){},setAttribute(){},getBoundingClientRect(){return {width:640,height:360,top:1300,bottom:1660,left:0,right:640};}});
}
function create(origin,original,frame=false){
 const install=element('Guárdala como app','velo centro bloqueo'),other=element('Confirmar cierre de sesión','velo centro bloqueo');
 const doc=Object.assign(target(),{nodes:[install,other],videos:[],panels:[],
  querySelectorAll(s){return s==='video'?this.videos:this.nodes.filter(n=>n.matches(s));},
  createElement(){return element();}});
 doc.body={appendChild(n){doc.panels.push(n);}};
 const frames=[],observers=[],win=target(),navigator={userAgent:original,platform:'MacIntel'};
 Object.assign(win,{matchMedia:q=>({matches:q==='(min-width: 1000px)',media:q,addListener(){}})});
 const context={window:win,location:{origin},navigator,document:doc,innerWidth:1920,innerHeight:1080,
  MutationObserver:class {constructor(cb){this.cb=cb;observers.push(this);}observe(){}disconnect(){this.closed=true;}},
  requestAnimationFrame:f=>frames.push(f),setTimeout:f=>frames.push(f)};
 win.top=frame?{}:win;
 const env=vm.createContext(context);
 vm.runInContext(script,env);
 return {env,win,doc,install,other,navigator,frames,observers,flush(){while(frames.length)frames.shift()();}};
}
function key(doc,k){let stopped=false; doc.dispatch('keydown',{keyCode:k,preventDefault(){stopped=true;},stopImmediatePropagation(){}});return stopped;}
check('metadata safe and consistent',()=>{assert.equal(info.vendorExtensions.userAgent,ua);assert.equal(info.trustLevel,'netcast');assert.deepEqual(info.requiredACG,[]);assert.equal(info.resolution,'1920x1080');assert(!info.privilegedJail);});
for (const original of [ua,'LG webOS UA']){
 const e=create('https://epictvparaiphone.top',original);
 check('JS identity '+original,()=>assert.equal(e.navigator.userAgent,ua));
 check('standalone '+original,()=>assert.equal(e.navigator.standalone,true));
 check('media queries preserved '+original,()=>{assert(e.win.matchMedia('(display-mode: standalone)').matches);assert(e.win.matchMedia('(min-width: 1000px)').matches);assert(!e.win.matchMedia('(max-width: 200px)').matches);});
 check('only installation notice hidden',()=>{assert.equal(e.install.style.getPropertyValue('display'),'none');assert.equal(e.other.style.getPropertyValue('display'),'');});
 check('style mutation restores selectively',()=>{e.install.style.setProperty('display','block','');e.observers[0].cb([{type:'attributes',attributeName:'style',target:e.install}]);e.flush();assert.equal(e.install.style.getPropertyValue('display'),'none');});
 check('later notice hidden after DOM update',()=>{const n=element('Abrir como app web','velo centro bloqueo');e.doc.nodes.push(n);e.observers[0].cb([{type:'childList',addedNodes:[n],removedNodes:[]}]);e.flush();assert.equal(n.style.getPropertyValue('display'),'none');});
 check('repeated injection no duplicate observer',()=>{vm.runInContext(script,e.env);assert.equal(e.observers.length,1);});
 check('diagnostic opens and closes',()=>{assert(key(e.doc,406));assert(e.doc.panels[0].textContent.includes(original));assert(key(e.doc,461));assert(!e.doc.panels[0].isConnected);});
 check('yellow centers active video only',()=>{let moves=0;const v=Object.assign(element(),{paused:false,ended:false,videoWidth:1280,videoHeight:720,closest:()=>null,scrollIntoView:()=>moves++});e.doc.videos=[v];assert(key(e.doc,405));assert.equal(moves,1);v.paused=true;assert(!key(e.doc,405));});
 check('observer ends at non-persisted pagehide',()=>{e.win.dispatch('pagehide',{persisted:false});assert(e.observers[0].closed);});
}
for(const [origin,frame] of [['https://example.test',false],['http://epictvparaiphone.top',false],['https://epictvparaiphone.top',true],['https://epictvparaiphone.top.evil.test',false]]){
 check('scope restricted '+origin+' frame='+frame,()=>{const e=create(origin,'original',frame);assert.equal(e.navigator.userAgent,'original');assert.equal(e.observers.length,0);assert.equal(e.install.style.getPropertyValue('display'),'');});
}
function bootstrap(){
 const elements={open:element(),diag:element(),report:element(),status:element()};
 const timers=new Map(),dest=[];let id=0;
 const doc=Object.assign(target(),{hidden:false,getElementById:x=>elements[x]});
 const win=Object.assign(target(),{location:{replace:x=>dest.push(x)}});
 const env={document:doc,window:win,navigator:{userAgent:ua,platform:'MacIntel'},innerWidth:1920,innerHeight:1080,setTimeout:f=>{timers.set(++id,f);return id;},clearTimeout:i=>timers.delete(i)};
 vm.runInNewContext(boot,env);
 return {elements,doc,win,dest,timers,fire(){for(const [i,f] of [...timers]){timers.delete(i);f();}}};
}
check('automatic direct launch',()=>{const e=bootstrap();e.fire();assert.deepEqual(e.dest,['https://epictvparaiphone.top/iphone/']);});
check('diagnostic cancels automatic launch and manual continues',()=>{const e=bootstrap();e.elements.diag.dispatch('click');e.fire();assert.equal(e.dest.length,0);assert(e.elements.report.textContent.includes(ua));e.elements.open.dispatch('click');assert.equal(e.dest.length,1);});
check('background does not launch',()=>{const e=bootstrap();e.doc.hidden=true;e.doc.dispatch('visibilitychange');e.fire();assert.equal(e.dest.length,0);e.doc.hidden=false;e.doc.dispatch('visibilitychange');e.fire();assert.equal(e.dest.length,1);});

check('regression: a reused installation dialog must not hide an ordinary dialog',()=>{
 const e=create('https://epictvparaiphone.top',ua);
 e.install.textContent='Confirmar cierre de sesión';
 e.observers[0].cb([{type:'characterData',target:{nodeType:3,parentElement:e.install}}]);e.flush();
 assert.notEqual(e.install.style.getPropertyValue('display'),'none');
});

check('regression: class removal restores the site style',()=>{
 const e=create('https://epictvparaiphone.top',ua);
 e.install.style.setProperty('display','flex','');
 e.observers[0].cb([{type:'attributes',attributeName:'style',target:e.install}]);e.flush();
 assert.equal(e.install.style.getPropertyValue('display'),'none');
 e.install.classes='dialog';
 e.observers[0].cb([{type:'attributes',attributeName:'class',target:e.install}]);e.flush();
 assert.equal(e.install.style.getPropertyValue('display'),'flex');
});
check('regression: detached modal releases the owned inline style',()=>{
 const e=create('https://epictvparaiphone.top',ua);
 e.doc.nodes=e.doc.nodes.filter(n=>n!==e.install);
 e.observers[0].cb([{type:'childList',addedNodes:[],removedNodes:[e.install]}]);e.flush();
 assert.equal(e.install.style.getPropertyValue('display'),'');
});
check('unrelated DOM mutations do not schedule scans',()=>{
 const e=create('https://epictvparaiphone.top',ua), n=element('unrelated','x');
 e.observers[0].cb([{type:'childList',target:n,addedNodes:[n],removedNodes:[]}]);
 assert.equal(e.frames.length,0);
});
check('site-owned hidden notice not restored on reclassification',()=>{
 const e=create('https://epictvparaiphone.top',ua), n=element('Guárdala como app','velo centro bloqueo');
 n.style.setProperty('display','none','important');e.doc.nodes.push(n);
 e.observers[0].cb([{type:'childList',addedNodes:[n],removedNodes:[]}]);e.flush();
 n.textContent='Other';e.observers[0].cb([{type:'characterData',target:{nodeType:3,parentElement:n}}]);e.flush();
 assert.equal(n.style.getPropertyValue('display'),'none');
});
check('Back not intercepted after diagnostic is removed by site',()=>{
 const e=create('https://epictvparaiphone.top',ua);key(e.doc,406);e.doc.panels[0].remove();
 assert(!key(e.doc,461));
});
check('yellow not intercepted when video is already in the viewport',()=>{
 const e=create('https://epictvparaiphone.top',ua);
 e.doc.videos=[Object.assign(element(),{paused:false,ended:false,videoWidth:1280,videoHeight:720,closest:()=>null,getBoundingClientRect:()=>({width:640,height:360,top:50,bottom:410,left:0,right:640})})];
 assert(!key(e.doc,405));
});
check('manual arrow navigation cancels countdown',()=>{
 const e=bootstrap();e.doc.dispatch('keydown',{keyCode:39,preventDefault(){}});e.fire();assert.equal(e.dest.length,0);
});
console.log('TOTAL '+count+' PASS');


