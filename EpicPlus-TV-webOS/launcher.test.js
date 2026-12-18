const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/app.js','utf8');
function harness(options={}){
 let now=10000, next=0, events={}, timers=new Map(), calls=[], doc;
 const ids=['open','resume','diagnostic','diagnostics','status','detail','bridgeState','lastResult','attemptCount'];
 const elements={};for(const id of ids)elements[id]={id,hidden:id==='diagnostics',textContent:'',attrs:{},events:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.events[k]=f},focus(){doc.activeElement=this}};
 doc={getElementById:id=>elements[id],addEventListener(k,f){events[k]=f},activeElement:null};
 function Bridge(){this.call=(uri,body)=>{if(options.throwCall)throw Error('test');calls.push({uri,payload:JSON.parse(body),reply:x=>this.onservicecallback(x)});};}
 const ctx={document:doc,window:options.noBridge?{}:{PalmServiceBridge:Bridge},Date:{now:()=>now},setTimeout(fn,ms){timers.set(++next,{fn,at:now+ms});return next;},clearTimeout(id){timers.delete(id)}};
 vm.runInNewContext(source,ctx);
 function tick(ms){let end=now+ms;while(true){let due=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;now=due[1].at;timers.delete(due[0]);due[1].fn();}now=end;}
 return {elements,calls,events,doc,tick,click(id){elements[id].events.click()},reply(index,response){calls[index].reply(typeof response==='string'?response:JSON.stringify(response));}};
}
let h=harness();h.events.webOSLaunch();h.tick(120);assert.equal(h.calls.length,1);
assert.deepEqual(h.calls[0].payload,{id:'io.github.sarahahzub.chromium',params:{target:'https://epictvparaiphone.top/iphone/',fullscreen:true}});
assert.equal(h.calls[0].uri,'luna://com.webos.applicationManager/launch');
h.click('open');h.click('resume');h.events.webOSRelaunch();assert.equal(h.calls.length,1);
h.reply(0,{returnValue:true});assert.match(h.elements.status.textContent,/aceptada/);h.click('open');assert.equal(h.calls.length,1);
h.tick(1001);h.click('resume');assert.deepEqual(h.calls[1].payload,{id:'io.github.sarahahzub.chromium',params:{}});
h.reply(1,{returnValue:true});h.click('diagnostic');assert.equal(h.elements.diagnostics.hidden,false);assert.equal(h.elements.diagnostic.attrs['aria-expanded'],'true');assert.match(h.elements.attemptCount.textContent,/2$/);
h.click('diagnostic');assert.equal(h.elements.diagnostics.hidden,true);
h.events.keydown({key:'ArrowRight',preventDefault(){}});assert.equal(h.doc.activeElement.id,'resume');h.events.keydown({keyCode:39,preventDefault(){}});assert.equal(h.doc.activeElement.id,'diagnostic');
h=harness();h.tick(120);h.tick(10000);assert.match(h.elements.status.textContent,/Sin confirmación/);h.tick(15000);assert.equal(h.calls.length,1);
h.click('open');assert.equal(h.calls.length,2);h.reply(0,{returnValue:true});assert.match(h.elements.status.textContent,/Abriendo portal/);
h.reply(1,{returnValue:false,errorCode:123});assert.match(h.elements.status.textContent,/123/);h.click('open');assert.equal(h.calls.length,3);h.reply(2,'invalid');assert.match(h.elements.status.textContent,/no interpretable/);
h=harness({noBridge:true});h.tick(120);assert.equal(h.calls.length,0);assert.match(h.elements.status.textContent,/No se puede/);
h=harness({throwCall:true});h.tick(120);assert.match(h.elements.status.textContent,/Error de lanzamiento/);
h=harness();h.click('resume');h.tick(120);assert.equal(h.calls.length,1);assert.deepEqual(h.calls[0].payload.params,{});
h=harness();h.tick(120);h.reply(0,{returnValue:true});h.tick(1001);h.events.webOSRelaunch();assert.equal(h.calls.length,2);assert.equal(h.calls[1].payload.params.fullscreen,true);
console.log('PASS: auto launch, exact payload, debounce, retry, timeout, stale callback, error, missing bridge, thrown call, resume, focus, diagnostics and relaunch.');
