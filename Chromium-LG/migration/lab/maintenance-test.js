"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const E=path.join(process.argv[2],"overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(E,f),"utf8");
const flush=()=>new Promise(r=>setImmediate(r));
function make(mode,opts={}){
 let now=180000,mb=250,queries=0,memReads=0,discards=[],stallQuery=null,stallRead=null,stale=false,decoderFailed=false;
 let session={klBootStarted:0,liveMemoryState:{low:0,state:"normal"}},settings=opts.disabled?{settingsVersion:8,tabLimit:0,discardMinutes:0,autoRecovery:false,profile:"quality"}:{settingsVersion:8,tabLimit:3,discardMinutes:"auto"},tabs=[{id:1,active:true,lastAccessed:179000},{id:2,lastAccessed:170000}];
 const events={},evt=name=>({addListener:f=>{if(name===opts.failEvent)throw Error("Registration failed");(events[name]||(events[name]=[])).push(f);}});
 const chrome={runtime:{id:"test",getURL:n=>n,onStartup:evt("startup"),onMessage:evt("message"),sendNativeMessage:async(_,x)=>x},
  storage:{local:{get:async()=>({settings,hardware:true,hwH264:false,lowMem:false}),set:async()=>{}},session:{get:async ks=>{if(stallRead){const f=stallRead;stallRead=null;return f.promise;}return Object.fromEntries(ks.map(k=>[k,session[k]]))},set:async s=>Object.assign(session,s)},onChanged:evt("storage")},
  windows:{getAll:async()=>[{focused:true}],get:async()=>({focused:true}),onFocusChanged:evt("focus")},
  tabs:{query:async()=>{queries++;if(stallQuery){const f=stallQuery;stallQuery=null;return f.promise;}return tabs.map(t=>({...t}));},get:async id=>tabs.find(t=>t.id===id),sendMessage:async id=>tabs.find(t=>t.id===id)?.playing?{paused:false}:null,discard:async id=>{discards.push(id);tabs.find(t=>t.id===id).discarded=true;}},
  alarms:{create(){},onAlarm:evt("alarm")},declarativeNetRequest:{updateDynamicRules:async()=>{}}};
 for(const n of ["onCreated","onRemoved","onUpdated","onActivated","onReplaced","onMoved","onAttached","onDetached"])if(n!==opts.missingEvent)chrome.tabs[n]=evt(n);
 // Existing stable worker requires onCreated; missing event case uses onMoved.
 const c=vm.createContext({chrome,console,URL,AbortController,Date:class extends Date{static now(){return now}},setTimeout,clearTimeout,
  fetch:async url=>({json:async()=>url==="mem.json"?(memReads++,{sampledAt:stale?now-30000:now,availMB:mb,totalMB:1800,decoderFailed}):{hardware:true,h264:!!opts.old,labDecoderWatch:!!opts.old,labMaintenance:mode}}),
  importScripts(...files){for(const f of files)vm.runInContext(read(f),c)}});
 vm.runInContext(read("bg.js"),c);
 const fire=(name,...args)=>{for(const f of events[name]||[])f(...args);};
 const alarm=async(step=30000)=>{now+=step;await events.alarm[0]({name:"tvtools-discard"});};
 const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
 return {c,alarm,fire,session,discards,listenerCount:n=>(events[n]||[]).length,ready:async()=>{await flush();await c.settingsSerial;},get queries(){return queries},get memReads(){return memReads},get now(){return now},set mb(v){mb=v},set stale(v){stale=v},set decoderFailed(v){decoderFailed=v},set tabs(v){tabs=v},set settings(v){settings=v},stallQuery:()=>stallQuery=deferred(),stallRead:()=>stallRead=deferred()};
}
(async()=>{
 // Compare 10 identical healthy cycles with no candidate due.
 let classic=make("classic"),adaptive=make("adaptive");await classic.ready();await adaptive.ready();
 assert.equal(adaptive.c.klMaintenanceMode,"adaptive");
 for(let i=0;i<10;i++){await classic.alarm();await adaptive.alarm();}
 assert.equal(classic.queries,10);assert.equal(adaptive.queries,5);assert.equal(adaptive.memReads,10);assert.deepEqual(adaptive.discards,[]);
 console.log(JSON.stringify({case:"healthy quiet tabs",classicQueries:10,adaptiveQueries:5,pressureSamples:10}));
 // Every relevant or unknown tab event restores a full query.
 let m=make("adaptive");await m.ready();await m.alarm();let q=m.queries;
 m.fire("onUpdated",2,{audible:false});await m.alarm();assert.equal(m.queries,q+1);
 // Presentation updates do not defeat a safe one-cycle skip; RAM still
 // sampled each time and the next full query is mandatory.
 let anim=make("adaptive"),oldMode=make("classic");await anim.ready();await oldMode.ready();
 for(let i=0;i<10;i++){
  anim.fire("onUpdated",2,{title:"Episode "+i,favIconUrl:"icon"+i});await anim.alarm();await oldMode.alarm();
 }
 assert.equal(anim.queries,5);assert.equal(oldMode.queries,10);assert.equal(anim.memReads,10);
 assert.deepEqual(anim.discards,[]);
 for(const info of [{status:"complete"},{url:"https://example.test/"},{title:"x",audible:true},{pinned:true},{discarded:true},{autoDiscardable:false},{unknown:true},{},null,undefined]){
  const fresh=make("adaptive");await fresh.ready();await fresh.alarm();
  fresh.fire("onUpdated",2,info);await fresh.alarm();assert.equal(fresh.queries,2);
 }
 let same=make("adaptive");await same.ready();await same.alarm();same.c.klSetMaintenanceMode("adaptive");
 await same.alarm();assert.equal(same.queries,1);same.c.klSetMaintenanceMode("classic");
 await same.alarm();assert.equal(same.queries,2);
 console.log(JSON.stringify({case:"presentation-only updates",classicQueries:10,adaptiveQueries:5,pressureSamples:10}));
 // Stale high memory is unknown, never skips and never authorizes pressure discard.
 m.stale=true;q=m.queries;await m.alarm();assert.equal(m.queries,q+1);assert.equal(m.session.liveMemoryState.state,"unknown");
 // Valid low memory always queries; second low sample selects a protected candidate
 // only after original probes. A currently playing tab must never be discarded.
 m=make("adaptive");await m.ready();m.tabs=[{id:1,active:true,lastAccessed:1000},{id:2,playing:true,lastAccessed:1000},{id:3,lastAccessed:2000}];
 await m.alarm();m.mb=90;q=m.queries;await m.alarm();assert.equal(m.queries,q+1);assert.equal(m.session.liveMemoryState.state,"watch");
 await m.alarm();assert.equal(m.session.liveMemoryState.state,"low");assert.deepEqual(m.discards,[3]);
 m.mb=110;await m.alarm();assert.equal(m.session.liveMemoryState.state,"low");
 m.mb=125;await m.alarm();assert.equal(m.session.liveMemoryState.state,"normal");
 // Due age boundary, without any event. Watchdog never skips due work.
 m=make("adaptive");await m.ready();m.settings={settingsVersion:8,discardMinutes:5,tabLimit:0};
 m.tabs=[{id:1,active:true,lastAccessed:m.now-1000},{id:2,lastAccessed:m.now-269000}];
 await m.alarm();assert.equal(m.discards.length,0);await m.alarm();assert.deepEqual(m.discards,[2]);
 // Clock correction and long wake gaps invalidate a cached decision.
 m=make("adaptive");await m.ready();await m.alarm();q=m.queries;await m.alarm(-1000);assert.equal(m.queries,q+1);
 q=m.queries;await m.alarm(70000);assert.equal(m.queries,q+1);
 // Missing event API leaves classic polling intact.
 m=make("adaptive",{missingEvent:"onMoved"});await m.ready();assert.equal(m.c.klMaintenanceMode,"classic");await m.alarm();await m.alarm();assert.equal(m.queries,2);
 // Partial registration failure falls back to classic and cannot duplicate
 // earlier listeners when hardware metadata is applied again.
 m=make("adaptive",{failEvent:"onMoved"});await m.ready();assert.equal(m.c.klMaintenanceMode,"classic");
 const listenerCount=m.listenerCount("onUpdated");assert.equal(listenerCount,1);
 m.c.klSetMaintenanceMode("adaptive");assert.equal(m.listenerCount("onUpdated"),listenerCount);
 await m.alarm();await m.alarm();assert.equal(m.queries,2);
 // A stalled tab query must not block pressure state or later queue work.
 m=make("adaptive");await m.ready();m.mb=40;const pending=m.stallQuery();await m.alarm();
 assert.equal(m.session.liveMemoryState.state,"critical");assert.deepEqual(m.discards,[]);
 pending.resolve([{id:88,lastAccessed:1000}]);await flush();assert.deepEqual(m.discards,[]);
 await m.alarm();assert(m.queries>=2);
 // Stalled session read does not authorize destructive action; later cycles recover.
 m=make("adaptive");await m.ready();m.mb=40;const stuck=m.stallRead();await m.alarm();
 assert.deepEqual(m.discards,[]);stuck.resolve({liveMemoryState:{state:"normal",low:0}});await flush();
 await m.alarm();assert.equal(m.session.liveMemoryState.state,"critical");
 // With normal maintenance disabled, old NDL still observes the existing
 // heartbeat until a failure is latched. New NDL adds no polling at all.
 m=make("classic",{old:true,disabled:true});await m.ready();assert.equal(m.memReads,1);
 await m.alarm();assert.equal(m.memReads,2);assert.equal(m.queries,0);
 m.decoderFailed=true;await m.alarm();await m.c.klQueueHardware();
 assert.equal(m.memReads,3);assert.equal(m.c.klHardwareApplied.hardware,false);
 await m.alarm();assert.equal(m.memReads,3);assert.equal(m.queries,0);
 m=make("classic",{disabled:true});await m.ready();await m.alarm();assert.equal(m.memReads,0);assert.equal(m.queries,0);
 console.log("PASS LAB old decoder heartbeat: old-only watch even with maintenance disabled, stops after fallback, no extra polling on new decoder");
 console.log("PASS LAB maintenance: one-cycle watchdog, events, due time, low/unknown RAM, hysteresis, clock, playing protection, late read rejection");
})().catch(e=>{console.error(e);process.exit(1)});
