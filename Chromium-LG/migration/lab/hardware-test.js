"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const E=path.join(process.argv[2],"overlay/ext/tvtools");
const bg=fs.readFileSync(path.join(E,"bg.js"),"utf8");
const s=bg.slice(bg.indexOf("function klHardwareValues"),bg.indexOf("klLoadHardwareFlags().catch"));
const deadline=bg.slice(bg.indexOf("function deadline("),bg.indexOf("function canDiscard("));
const writes=[];let loader;
const c=vm.createContext({chrome:{runtime:{getURL:n=>n}},Date,Number,AbortController,setTimeout,clearTimeout,fetch:(...args)=>loader(...args),klStoreHardwareFlags:async v=>writes.push({...v})});
vm.runInContext(deadline+s,c);
(async()=>{
 const baseline={hardware:false,hwH264:true,lowMem:false,freeMB:null};
 for (const value of [null,{},[],{hardware:true},{hardware:true,h264:"false"},{hardware:"true",freeMB:-1},{hardware:1,freeMB:NaN}]) {
   loader=async()=>({json:async()=>value});await c.klLoadHardwareFlags();assert.deepEqual(writes.at(-1),baseline);
 }
 loader=async()=>({json:async()=>({hardware:true,h264:false,lowmem:true,freeMB:90})});
 await c.klLoadHardwareFlags();assert.deepEqual(writes.at(-1),{hardware:true,hwH264:false,lowMem:true,freeMB:90});
 loader=async()=>({json:async()=>({hardware:false,h264:true,lowmem:true,freeMB:30})});
 await c.klLoadHardwareFlags();assert.deepEqual(writes.at(-1),{hardware:false,hwH264:true,lowMem:true,freeMB:30});
 loader=async()=>({ok:false,json:async()=>({hardware:true})});await c.klLoadHardwareFlags();assert.deepEqual(writes.at(-1),baseline);
 loader=async()=>{throw Error("missing sample")};await c.klLoadHardwareFlags();assert.deepEqual(writes.at(-1),baseline);
 let complete,signal;loader=async(_,o)=>{signal=o.signal;return {json:()=>new Promise(r=>complete=r)}};
 await c.klLoadHardwareFlags();assert(signal.aborted);assert.deepEqual(writes.at(-1),baseline);
 const n=writes.length;complete({hardware:true});await new Promise(r=>setImmediate(r));assert.equal(writes.length,n);
 console.log("PASS LAB hardware: malformed/unavailable/timeout/late sample fails conservative; valid capabilities and low-memory policy preserved");
})().catch(e=>{console.error(e);process.exit(1)});
