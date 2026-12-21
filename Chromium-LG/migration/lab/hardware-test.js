"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const E=path.join(process.argv[2],"overlay/ext/tvtools"),bg=fs.readFileSync(path.join(E,"bg.js"),"utf8");
const s=bg.slice(bg.indexOf("var klHardwareDesired"),bg.indexOf("klLoadHardwareFlags().catch"));
const deadline=bg.slice(bg.indexOf("function deadline("),bg.indexOf("function canDiscard("));
const sample=bg.slice(bg.indexOf("async function tvMemorySample()"),bg.indexOf("// Keep only the existing 30-second"));
const flush=()=>new Promise(r=>setImmediate(r));
function make(){
 const writes=[],faults=[];let loader,hold=null,fail=false,now=1000000,mem={sampledAt:now,availMB:250,totalMB:1800,decoderFailed:false};
 let reads=0;
 const c=vm.createContext({chrome:{runtime:{getURL:n=>n}},Date:class extends Date{static now(){return now}},Number,AbortController,setTimeout,clearTimeout,
  fetch:(url,...args)=>url==="mem.json"?(reads++,Promise.resolve({json:async()=>mem})):loader(url,...args),
  klFault:k=>faults.push(k),klStoreHardwareFlags:async v=>{if(hold){let h=hold;hold=null;await h;}if(fail)throw Error("disk");writes.push({...v});}});
 vm.runInContext(fs.readFileSync(path.join(E,"memory.js"),"utf8")+deadline+s+sample,c);
 return {c,writes,faults,set loader(v){loader=v},set mem(v){mem=v},get now(){return now},get reads(){return reads},set fail(v){fail=v},stall(){let release;hold=new Promise(r=>release=r);return release}};
}
(async()=>{
 let m=make(),c=m.c,writes=m.writes;
 const baseline={hardware:false,hwH264:true,lowMem:false,freeMB:null};
 for (const value of [null,{},[],{hardware:true},{hardware:true,h264:"false"},{hardware:"true",freeMB:-1},{hardware:1,freeMB:NaN}]) {
   m.loader=async()=>({json:async()=>value});await c.klLoadHardwareFlags();assert.deepEqual(writes.at(-1),baseline);
 }
 m.loader=async()=>({json:async()=>({hardware:true,h264:false,lowmem:true,freeMB:90})});
 await c.klLoadHardwareFlags();assert.deepEqual(writes.at(-1),{hardware:true,hwH264:false,lowMem:true,freeMB:90});assert.equal(m.reads,0);
 m.loader=async()=>({json:async()=>({hardware:false,h264:true,lowmem:true,freeMB:30})});
 await c.klLoadHardwareFlags();assert.deepEqual(writes.at(-1),{hardware:false,hwH264:true,lowMem:true,freeMB:30});
 m.loader=async()=>({ok:false,json:async()=>({hardware:true})});await c.klLoadHardwareFlags();assert.deepEqual(writes.at(-1),baseline);
 m.loader=async()=>{throw Error("missing sample")};await c.klLoadHardwareFlags();assert.deepEqual(writes.at(-1),baseline);
 let complete,signal;m.loader=async(_,o)=>{signal=o.signal;return {json:()=>new Promise(r=>complete=r)}};
 await c.klLoadHardwareFlags();assert(signal.aborted);assert.deepEqual(writes.at(-1),baseline);
 const n=writes.length;complete({hardware:true});await flush();assert.equal(writes.length,n);
 for(const [level,reason,ok] of [["legacy","baseline",true],["full","manual",true],["medium","auto",true],
     ["saver","auto",true],["legacy","auto-state-write-failed",true],["custom","manual",false],["medium","other",false]]){
   m.loader=async()=>({json:async()=>({hardware:true,h264:false,labProfile:level,labReason:reason})});
   await c.klLoadHardwareFlags();assert.deepEqual(c.klBootProfile&&{...c.klBootProfile},ok?{level,reason}:null);
   assert(!("profile" in m.writes.at(-1)));
 }
 // Old hardware is checked using the existing RAM sample, not a new timer.
 m=make();c=m.c;m.loader=async()=>({json:async()=>({hardware:true,h264:true,labDecoderWatch:true,labMaintenance:"adaptive",lowmem:true,freeMB:90})});
 await c.klLoadHardwareFlags();assert.equal(m.reads,1);assert(c.klDecoderWatch);
 for(const bad of [{sampledAt:m.now-20001,decoderFailed:true},{sampledAt:m.now+1,decoderFailed:true},{sampledAt:m.now,decoderFailed:"true"}]){
   m.mem={availMB:90,totalMB:1800,...bad};await c.tvMemorySample();assert.equal(m.writes.length,1);assert(c.klDecoderWatch);
 }
 m.mem={sampledAt:m.now,availMB:200,totalMB:1800,decoderFailed:true};
 await c.tvMemorySample();await c.klQueueHardware();assert.deepEqual(m.writes.at(-1),{hardware:false,hwH264:true,lowMem:true,freeMB:90});
 assert.equal(c.klDecoderWatch,false);assert.equal(c.klDecoderFailed,true);
 // Healthy or spoofed subsequent samples cannot hot-promote hardware.
 m.mem={sampledAt:m.now,availMB:200,totalMB:1800,decoderFailed:false};await c.tvMemorySample();await c.klQueueHardware();assert.equal(m.writes.length,2);
 await c.klLoadHardwareFlags();assert.equal(m.writes.length,2);assert.equal(c.klHardwareApplied.hardware,false);
 // A fresh worker after a failed hw.json update sees the RAM marker
 // before publishing the old capabilities.
 m=make();c=m.c;m.loader=async()=>({json:async()=>({hardware:true,h264:true,labDecoderWatch:true,lowmem:true,freeMB:90})});
 m.mem={sampledAt:m.now,availMB:200,totalMB:1800,decoderFailed:true};await c.klLoadHardwareFlags();assert.equal(m.writes.length,1);assert.equal(m.writes[0].hardware,false);
 // New NDL does not observe an old-decoder marker.
 m=make();c=m.c;m.loader=async()=>({json:async()=>({hardware:true,h264:false,labDecoderWatch:true})});
 await c.klLoadHardwareFlags();assert.equal(m.reads,0);m.mem={sampledAt:m.now,availMB:200,totalMB:1800,decoderFailed:true};await c.tvMemorySample();assert.equal(m.writes[0].hardware,true);assert.equal(m.writes.length,1);
 // A stuck initial write can be followed by a downgrade, but never overlap.
 m=make();c=m.c;m.loader=async()=>({json:async()=>({hardware:true,h264:true,labDecoderWatch:true,lowmem:true,freeMB:90})});
 const release=m.stall(),boot=c.klLoadHardwareFlags();await flush();assert(c.klHardwarePending);
 m.mem={sampledAt:m.now,availMB:200,totalMB:1800,decoderFailed:true};await c.tvMemorySample();assert(c.klDecoderFailed);assert.equal(m.writes.length,0);
 release();await boot;await c.klQueueHardware();assert.deepEqual(m.writes.map(v=>v.hardware),[true,false]);
 // Failed storage writes do not block samples or retry in a tight loop.
 m=make();c=m.c;m.loader=async()=>({json:async()=>({hardware:true,h264:true,labDecoderWatch:true})});
 await c.klLoadHardwareFlags();m.fail=true;m.mem={sampledAt:m.now,availMB:200,totalMB:1800,decoderFailed:true};await c.tvMemorySample();await c.klQueueHardware();assert(m.faults.includes("hardwareWritesFailed"));
 await flush();const failures=m.faults.length;await flush();assert.equal(m.faults.length,failures);
 m.fail=false;await c.klQueueHardware();assert.equal(c.klHardwareApplied.hardware,false);
 console.log("PASS LAB hardware: malformed/unavailable/timeout/late sample fails conservative; boot and runtime old-NDL fallback, no hot promotion, serialized write/retry, preserved low-memory policy");
})().catch(e=>{console.error(e);process.exit(1)});
