"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const bg=fs.readFileSync(path.join(process.argv[2],"overlay/ext/tvtools/bg.js"),"utf8");
const part=bg.slice(bg.indexOf('var TV_HOST ='),bg.indexOf('\nsyncUserAgent();'));
const read=fs.readFileSync(path.join(process.argv[2],"overlay/ext/tvtools/maintenance-lab.js"),"utf8").split("async function klReadOnly")[1];
const deadline=bg.slice(bg.indexOf("function deadline("),bg.indexOf("function canDiscard("));
const ticks=()=>new Promise(r=>setImmediate(r));
const hold=()=>{let resolve,reject;let promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}};
function setup(){
 let have=false,focus=[{focused:true}],calls=[],faults=0,native=null,readFail=null,aborts=0,now=1000000;
 const c=vm.createContext({console:{warn(){}},Date:class extends Date{static now(){return now}},setTimeout,clearTimeout,AbortController,
  klFault(k){assert.equal(k,"screenReadsFailed");faults++},tvLoad:async()=>({settings:{screenSaver:"auto"}}),
  chrome:{runtime:{getURL:n=>n,sendNativeMessage:async(_,x)=>{calls.push(x.keepScreenOn);if(native){let n=native;native=null;await n.promise}have=x.keepScreenOn;return x}},windows:{getAll:async()=>{if(focus instanceof Error)throw focus;return focus}}},
  fetch:async(_,o)=>{if(o?.signal)o.signal.addEventListener("abort",()=>aborts++);if(readFail instanceof Error)throw readFail;if(readFail)return {json:()=>readFail.promise};return {ok:true,json:async()=>({keepScreenOn:have})}}
 });
 vm.runInContext(deadline+"\nasync function klReadOnly"+read+"\n"+part,c);
 c.KL_SCREEN_READ_MS=25;
 return {c,calls,get faults(){return faults},get have(){return have},get aborts(){return aborts},setNow:v=>now=v,setFocus:v=>focus=v,setRead:v=>readFail=v,setNative:v=>native=v};
}
(async()=>{
 let m=setup();await m.c.syncScreenSaver({screenSaver:"off"});assert.deepEqual(m.calls,[true]);
 m.setFocus(new Error("unknown"));await m.c.syncScreenSaver({screenSaver:"off"});assert.deepEqual(m.calls,[true,false]);assert.equal(m.have,false);
 m=setup();m.setFocus(hold().promise);await m.c.syncScreenSaver({screenSaver:"off"});assert.deepEqual(m.calls,[]);assert.equal(m.faults,1);
 m.setFocus([{focused:true}]);await m.c.syncScreenSaver({screenSaver:"off"});assert.deepEqual(m.calls,[true]);
 let reading=hold();m.setRead(reading);await m.c.syncScreenSaver({screenSaver:"auto"});assert.deepEqual(m.calls,[true,false]);assert.equal(m.aborts,1);
 reading.resolve({keepScreenOn:true});await ticks();assert.deepEqual(m.calls,[true,false]);
 m=setup();m.setFocus([]);m.setRead(new Error("no state"));await m.c.syncScreenSaver({screenSaver:"off"});assert.deepEqual(m.calls,[false]);
 m=setup();let n=hold();m.setNative(n);let p=m.c.syncScreenSaver({screenSaver:"off"});await ticks();assert.deepEqual(m.calls,[true]);
 const latest=m.c.syncScreenSaver({screenSaver:"auto"});await ticks();assert.deepEqual(m.calls,[true]);n.resolve();await Promise.all([p,latest]);assert.deepEqual(m.calls,[true,false]);assert.equal(m.have,false);
 m=setup();let focusing=hold();m.setFocus(focusing.promise);p=m.c.syncScreenSaver({screenSaver:"off"});await ticks();
 let auto=m.c.syncScreenSaver({screenSaver:"auto"});focusing.resolve([{focused:true}]);await Promise.all([p,auto]);assert.deepEqual(m.calls,[],"superseded OFF must never suppress saver");
 m=setup();let sampling=hold();m.setRead(sampling);p=m.c.syncScreenSaver({screenSaver:"off"});await ticks();
 auto=m.c.syncScreenSaver({screenSaver:"auto"});m.setRead(null);sampling.resolve({keepScreenOn:false});await Promise.all([p,auto]);assert.deepEqual(m.calls,[],"superseded OFF during state read must not suppress saver");
 m=setup();await m.c.syncScreenSaver({screenSaver:"off"});n=hold();m.setNative(n);p=m.c.syncScreenSaver({screenSaver:"auto"});await ticks();n.reject(Error("native failure"));await p;assert.equal(m.have,true);
 m.setNow(900000);await m.c.syncScreenSaver({screenSaver:"auto"});assert.deepEqual(m.calls,[true,false,false],"backward clock must not obstruct restoration");assert.equal(m.have,false);
 m=setup();m.setFocus([{focused:false}]);await m.c.syncScreenSaver({screenSaver:"off"});assert.deepEqual(m.calls,[true]);
 m.setNow(900000);await m.c.syncScreenSaver({screenSaver:"off"});assert.deepEqual(m.calls,[true,false],"backward clock must not extend unfocused grace");assert.equal(m.have,false);
 console.log("PASS LAB screensaver: bounded focus/state reads, unknown focus cannot disable saver, late read ignored, native calls serialized, latest mode restored, superseded writes skipped, clock rollback fail-safe");
})().catch(e=>{console.error(e);process.exitCode=1;});
