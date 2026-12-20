"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const EPOCH=Date.UTC(2026,11,19,10,0,0),baseMB=608,totalMB=1838,swapTotalMB=600,swapFreeMB=113;
function make(root,config={}){
 const read=f=>fs.readFileSync(path.join(root,f),"utf8");
 let now=EPOCH,mem={sampledAt:EPOCH,availMB:baseMB,totalMB,swapTotalMB,swapFreeMB,cpuPercent:null,gpu:"unknown"};
 let settings={settingsVersion:7,profile:"live",tabLimit:0,discardMinutes:"auto",autoMonitor:true,autoRecovery:true,...config};
 let tabs=new Map(),session={},alarms=[],listeners=[],removed=[],discarded=[],calls={memoryReads:0,tabQueries:0,sessionReads:0,sessionWrites:0,sessionBytesWritten:0,alarmCreates:0};
 let fault=false,failRead=false,failQuality=false,probes=[],warnings=0;const ev={addListener(){}};
 const chrome={runtime:{getURL:n=>"chrome-extension://test/"+n,onMessage:{addListener:f=>listeners.push(f)},onStartup:ev},
   storage:{local:{get:async()=>({settings,hardware:true,lowMem:false}),set:async()=>{}},session:{get:async keys=>{calls.sessionReads++;if(failRead&&keys.includes("liveMemoryState"))throw Error("injected snapshot failure");return Object.fromEntries(keys.map(k=>[k,session[k]]))},set:async vals=>{calls.sessionWrites++;calls.sessionBytesWritten+=Buffer.byteLength(JSON.stringify(vals));if(fault&&Object.hasOwn(vals,"klRecoveryBudget"))throw Error("injected");if(failQuality&&Object.hasOwn(vals,"klQualityCurrent"))throw Error("quality quota");Object.assign(session,vals)}},onChanged:ev},
   tabs:{query:async()=>{calls.tabQueries++;return [...tabs.values()].map(t=>({...t}))},get:async id=>({...tabs.get(id)}),sendMessage:async id=>{probes.push(id);if(tabs.get(id)?.probeFails)throw Error("no receiver");return tabs.get(id)?.video||null},
     discard:async id=>{if(tabs.has(id)&&!tabs.get(id).discarded){discarded.push(id);tabs.get(id).discarded=true;}},remove:async ids=>{for(const id of ids){removed.push(id);tabs.delete(id)}},onCreated:ev},
   windows:{get:async()=>({focused:true,state:"fullscreen"}),getAll:async()=>[{focused:true}],onFocusChanged:ev},
   alarms:{get:async()=>config.existingAlarm?{name:"tvtools-discard",periodInMinutes:0.5}:undefined,create(){calls.alarmCreates++},onAlarm:{addListener:f=>alarms.push(f)}},declarativeNetRequest:{updateDynamicRules:async()=>{}}
 };
 const ctx=vm.createContext({chrome,console:{log(){},warn(){warnings++}},URL,Date:class extends Date{static now(){return now}},setTimeout,clearTimeout,fetch:async url=>({json:async()=>{if(url.endsWith("mem.json")){calls.memoryReads++;return mem}return {hardware:true}}}),importScripts(...files){for(const f of files)vm.runInContext(read(f),ctx)}});
 vm.runInContext(read("bg.js"),ctx);
 vm.runInContext(read("live-policy.js"),ctx);
 function put(t){tabs.set(t.id,{active:false,pinned:false,audible:false,autoDiscardable:true,discarded:false,windowId:1,lastAccessed:now-120000,...t})}
 put({id:1,active:true,lastAccessed:now,video:{paused:false}});
 const drain=async()=>{await ctx.memorySerial;await new Promise(r=>setImmediate(r));};
 async function tick(offset,mb,extra={}){now=EPOCH+offset;mem={...mem,sampledAt:now,availMB:mb,...extra};await alarms[0]({name:"tvtools-discard"});await drain();}
 async function send(msg){const r=await new Promise(resolve=>listeners.at(-1)(msg,{tab:{id:1},frameId:0},resolve));await drain();return r;}
 return {ctx,put,tick,send,drain,calls,session,discarded,removed,tabs,get now(){return now},set now(n){now=n},set fault(v){fault=v},set failRead(v){failRead=v},set failQuality(v){failQuality=v},probes};
}

const root=process.argv[2]||path.join(__dirname,"../overlay/ext/tvtools");
const compareOnly=process.argv.length>2;
const out={};
(async()=>{
 for(const mode of ["stable","measured-range","swap-full","pressure","invalid-memory","network"]){
   const m=make(root);await m.drain();
   for(let t=0;t<=72*3600000;t+=30000){
     let mb=608,extra={};
     if(mode==="measured-range")mb=360+(Math.floor(t/30000)%42);
     if(mode==="swap-full"){mb=380;extra.swapFreeMB=0;}
     if(mode==="pressure")mb=t%3600000>3300000?45:380;
     if(mode==="invalid-memory")mb=t%3600000>3300000?null:380;
     await m.tick(t,mb,extra);
   }
   out[mode]={hours:72,alarms:8641,discarded:m.discarded.length,memReads:m.calls.memoryReads,tabQueries:m.calls.tabQueries,sessionReads:m.calls.sessionReads,sessionWrites:m.calls.sessionWrites,sessionBytesWritten:m.calls.sessionBytesWritten,keys:Object.keys(m.session)};
   assert.equal(m.discarded.length,0);assert.equal(m.calls.memoryReads,8641);
   assert.equal(m.calls.sessionReads,8641);assert(!Object.keys(m.session).some(k=>k.startsWith("klQuality")||k==="liveMonitor"||k==="klPlayback"));
   if(["stable","measured-range","swap-full","network"].includes(mode))assert.equal(m.calls.sessionWrites,1);
 }
 if(!compareOnly){
   assert(out.stable.sessionReads<13827);assert(out.stable.sessionWrites<6483);
   // One bounded search skips a playing silent background tab and unloads the next safe tab.
   const m=make(root);m.put({id:2,lastAccessed:EPOCH-240000,video:{paused:false}});m.put({id:3,lastAccessed:EPOCH-180000,video:{paused:true}});m.put({id:4,pinned:true});m.put({id:5,audible:true});
   await m.tick(0,45);assert.deepEqual(m.discarded,[3]);assert.deepEqual(m.probes,[2,3,3]);assert(!m.tabs.get(2).discarded);assert(!m.tabs.get(1).discarded);
   // At most three candidates plus a final selected probe, no more than one discard per cycle. The fourth tab must not be touched.
   const bounded=make(root);
   for(let i=2;i<=5;i++)bounded.put({id:i,lastAccessed:EPOCH-300000+i*1000,video:{paused:i===5}});
   await bounded.tick(0,45);assert.deepEqual(bounded.probes,[2,3,4]);assert.equal(bounded.discarded.length,0);
   // Unknown media response is not proof of no playback; search the next confirmed candidate.
   const unknown=make(root);unknown.put({id:2,lastAccessed:EPOCH-240000,probeFails:true});unknown.put({id:3,lastAccessed:EPOCH-180000,video:{paused:true}});
   await unknown.tick(0,45);assert.deepEqual(unknown.discarded,[3]);assert.deepEqual(unknown.probes,[2,3,3]);
   // A bad session snapshot stops discard, even with urgent RAM; no reservation or extra candidates.
   const failure=make(root);failure.put({id:2,lastAccessed:EPOCH-240000});failure.failRead=true;
   await failure.tick(0,45);assert.equal(failure.discarded.length,0);assert.equal(failure.probes.length,0);
   // An old ordinary reporting message is ignored without memory history writes.
   const q=make(root);await q.tick(0,608);
   let reads=q.calls.sessionReads,writes=q.calls.sessionWrites;
   await q.send({type:"kl-live-sample",sample:{status:"playing",online:true,live:true},recover:false});
   assert.equal(q.calls.sessionReads,reads);assert.equal(q.calls.sessionWrites,writes);
   // Startup grace applies only to routine age-based unloading; critical RAM remains protected.
   const start=make(root);start.put({id:2,lastAccessed:EPOCH-3600000,video:{paused:true}});
   await start.tick(0,379);assert.equal(start.session.klBootStarted,EPOCH);assert.equal(start.discarded.length,0);
   await start.tick(60000,379);assert.equal(start.discarded.length,0);
   await start.tick(90000,379);assert.deepEqual(start.discarded,[2]);assert.equal(start.ctx.klHealthSnapshot().bootDeferred,2);
   const existing=make(root,{existingAlarm:true});await existing.drain();assert.equal(existing.calls.alarmCreates,0);
   const overlap=make(root);await Promise.all([overlap.tick(0,379),overlap.tick(0,379)]);
   assert.equal(overlap.calls.memoryReads,1);assert.equal(overlap.ctx.klHealthSnapshot().alarmCoalesced,1);
   // Low memory denies an auxiliary recovery without consuming its global retry budget.
   const pressure=make(root);await pressure.tick(0,45);
   const request={type:"kl-live-sample",sample:{status:"stalled",live:true,online:true,reason:"buffered-stall",buffer:3,ready:3,playedMs:60000,area:600000},recover:true};
   assert.equal((await pressure.send(request)).recover,false);assert.equal(pressure.session.klRecoveryBudget,undefined);
   assert.equal(pressure.ctx.klHealthSnapshot().recoveryPressureDenied,1);
   await pressure.tick(30000,379);assert.equal((await pressure.send(request)).recover,true);
   out.extra="PASS: bounded selection, startup grace, pressure bypass, coalesced alarms, low-memory recovery denial and no diagnostic history";
 }
 console.log(JSON.stringify(out,null,2));
})().catch(err=>{console.error(err);process.exit(1)});
