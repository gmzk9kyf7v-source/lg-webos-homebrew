"use strict";
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const E=path.join(process.argv[2],"overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(E,f),"utf8");
const step=()=>new Promise(r=>setImmediate(r));
const defer=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const sample={type:"kl-live-sample",recover:true,sample:{status:"stalled",live:true,online:true,reason:"buffered-stall",buffer:2,ready:3}};
function make(shared){
 const state=shared||{session:{klBootStarted:0,liveMemoryState:{state:"normal",low:0}},now:240000,mb:250,tabs:[{id:1,active:true,windowId:1,lastAccessed:239000},{id:2,lastAccessed:1000},{id:3,lastAccessed:2000}],discards:[],writes:0,reads:0,mem:0};
 let holdWrite=null,holdDiscard=null,holdGet=null;
 const events={},evt=n=>({addListener:f=>(events[n]||(events[n]=[])).push(f)});
 const chrome={runtime:{id:"test",getURL:n=>n,onStartup:evt("startup"),onMessage:evt("message"),sendNativeMessage:async(_,x)=>x},
  storage:{local:{get:async()=>({settings:{settingsVersion:8,profile:"live",tabLimit:2,discardMinutes:"auto"},hardware:true,hwH264:false,lowMem:false}),set:async()=>{}},session:{
  get:async ks=>{state.reads++;return Object.fromEntries(ks.map(k=>[k,state.session[k]]))},
  set:async v=>{state.writes++;if(holdWrite&&holdWrite.when(v)){let t=holdWrite;holdWrite=null;await t.promise;}Object.assign(state.session,v)}},onChanged:evt("storage")},
  windows:{getAll:async()=>[{focused:true}],get:async()=>({focused:true,state:"fullscreen"}),onFocusChanged:evt("focus")},
  tabs:{query:async()=>state.tabs.map(t=>({...t})),get:async id=>{if(holdGet){let t=holdGet;holdGet=null;await t.promise;}return state.tabs.find(t=>t.id===id)},sendMessage:async()=>null,discard:async id=>{state.discards.push(id);if(holdDiscard){let t=holdDiscard;holdDiscard=null;await t.promise;}state.tabs.find(t=>t.id===id).discarded=true;},onCreated:evt("created")},
  alarms:{create(){},onAlarm:evt("alarm")},declarativeNetRequest:{updateDynamicRules:async()=>{}}};
 const c=vm.createContext({chrome,console,URL,AbortController,Date:class extends Date{static now(){return state.now}},setTimeout,clearTimeout,
  fetch:async url=>({json:async()=>url==="mem.json"?(state.mem++,{sampledAt:state.now,availMB:state.mb,totalMB:1800}):{hardware:true,h264:false}}),
  importScripts(...files){for(const f of files)vm.runInContext(read(f),c)}});
 vm.runInContext(read("bg.js"),c);
 c.KL_MUTATION_MS=30;
 const ready=async()=>{await step();await c.settingsSerial};
 const alarm=async()=>{state.now+=30000;await events.alarm[0]({name:"tvtools-discard"})};
 const request=(msg=sample,sender={tab:{id:1},frameId:0})=>new Promise(resolve=>{for(const f of events.message)f(msg,sender,resolve);});
 return {state,c,ready,alarm,request,blockWrite(when){return holdWrite={...defer(),when}},blockDiscard(){return holdDiscard=defer()},blockGet(){return holdGet=defer()}};
}
(async()=>{
 // A stalled native discard returns after the deadline, keeps the gate and
 // journal, and never invokes the next candidate, even across worker restart.
 let m=make();await m.ready();let d=m.blockDiscard();await m.alarm();
 assert.deepEqual(m.state.discards,[2]);assert.equal(m.state.session.klDiscardJournal,true);assert(m.c.klMutationBusy());
 const mem=m.state.mem;await m.alarm();assert.equal(m.state.mem,mem+1);assert.deepEqual(m.state.discards,[2]);
 assert.equal((await m.request()).recover,false);
 const writesBeforeStatus=m.state.writes;
 assert.equal((await m.request({type:"kl-lab-health"},{id:"test",url:"https://example.test/"})).ok,false);
 const status=await m.request({type:"kl-lab-health"},{id:"test",url:"options.html"});
 assert.equal(status.ok,true);assert.equal(status.pending,true);assert.equal(status.journal,"blocked");assert.equal(m.state.writes,writesBeforeStatus);
 const nodes={labHealthCheck:{disabled:false},labHealthStatus:{textContent:""}};
 const ui=vm.createContext({setTimeout,clearTimeout,Number});
 vm.runInContext(read("lab-health-ui.js"),ui);
 let requests=0;ui.labHealthInit({getElementById:id=>nodes[id]},async()=>{requests++;return status});
 assert.equal(requests,0);await nodes.labHealthCheck.onclick();assert.match(nodes.labHealthStatus.textContent,/Descarga incierta/);assert.equal(nodes.labHealthCheck.disabled,false);
 status.boot={level:"medium",reason:"auto"};await nodes.labHealthCheck.onclick();
 assert.match(nodes.labHealthStatus.textContent,/medio \(selección automática\)/);
 status.boot={level:"__proto__",reason:"secret"};await nodes.labHealthCheck.onclick();
 assert(!nodes.labHealthStatus.textContent.includes("secret"));
 let n=make(m.state);await n.ready();await n.alarm();assert.deepEqual(m.state.discards,[2]);assert.equal((await n.request()).recover,false);
 d.resolve();await step();assert.equal(m.c.klMutationBusy(),false);
 await m.alarm();await n.alarm();assert.deepEqual(m.state.discards,[2]);assert.equal(m.state.session.klDiscardJournal,true);
 // Simulate a full browser restart (storage.session cleared).
 m.state.mb=40;m.state.session={klBootStarted:0,liveMemoryState:{state:"normal",low:0}};n=make(m.state);await n.ready();await n.alarm();assert.deepEqual(m.state.discards,[2,3]);assert.equal(m.state.session.klDiscardJournal,null);
 console.log("PASS LAB mutation: hung discard, continued RAM monitoring, worker restart journal, full browser restart recovery");
 // A failed/late reservation never triggers the actual operation.
 m=make();await m.ready();let r=m.blockWrite(v=>v.klDiscardJournal===true);await m.alarm();assert(m.c.klMutationBusy());assert.deepEqual(m.state.discards,[]);
 await m.alarm();assert.deepEqual(m.state.discards,[]);r.resolve();await step();assert.equal(m.state.session.klDiscardJournal,true);await m.alarm();assert.deepEqual(m.state.discards,[]);
 // Ordinary session writes are bounded but protected against overlap; an
 // existing late write cannot consume or release a second authorization.
 m=make();await m.ready();r=m.blockWrite(v=>Object.hasOwn(v,"example"));
 assert.equal(await m.c.sessionWrite("example",1),false);const writes=m.state.writes;
 assert.equal(await m.c.sessionWrite("example",2),false);assert.equal(m.state.writes,writes);
 assert.equal(await m.c.sessionRead("example"),1);
 r.resolve();await step();assert.equal(m.state.session.example,1);assert.equal(await m.c.sessionWrite("example",3),true);assert.equal(m.state.session.example,3);
 // Denied recovery while a budget mutation is pending; no late reply grants
 // authority. A burst is coalesced to at most one attempted reservation.
 m=make();await m.ready();r=m.blockWrite(v=>Object.hasOwn(v,"klRecoveryBudget"));
 const first=m.request();await step();
 const burst=await Promise.all(Array.from({length:50},()=>m.request()));assert(burst.every(v=>v.recover===false));assert.equal((await first).recover,false);
 assert(m.c.klMutationBusy());r.resolve();await step();assert.equal(m.state.session.klRecoveryBudget.length,1);assert.equal((await m.request()).recover,false);
 assert.equal(m.c.klHealthSnapshot().recoveryCoalesced,50);
 // Malformed journal values are not interpreted as absence.
 m=make();await m.ready();m.state.session.klDiscardJournal={unexpected:1};await m.alarm();assert.deepEqual(m.state.discards,[]);assert.equal((await m.request()).recover,false);
 // A failed journal clearance is fail closed across worker revival.
 m=make();await m.ready();r=m.blockWrite(v=>v.klDiscardJournal===null);let a=m.alarm();await step();r.reject(Error("clear failed"));await a;
 assert.deepEqual(m.state.discards,[2]);assert.equal(m.state.session.klDiscardJournal,true);n=make(m.state);await n.ready();await n.alarm();assert.deepEqual(m.state.discards,[2]);
 // Same-tab fullscreen lookup rejects late read and then can retry.
 m=make();await m.ready();const get=m.blockGet();const f=m.request({type:"kl-fullscreen"});assert.equal((await f).fullscreen,false);get.resolve();await step();assert.equal((await m.request({type:"kl-fullscreen"})).fullscreen,true);
 console.log("PASS LAB mutation: late reservation, no overlapping writes, 50 recovery requests coalesced, malformed/failed journal, bounded fullscreen");
})().catch(e=>{console.error(e);process.exit(1)});
