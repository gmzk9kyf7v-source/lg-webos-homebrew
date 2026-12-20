const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const ctx=vm.createContext({Date});
for(const n of ["settings.js","memory.js","summary.js","quality.js","monitor-store.js","live-policy.js","report.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools",n),"utf8"),ctx);
const measured={memTotalKB:1881924,memAvailableKB:622148,swapTotalKB:614396,swapFreeKB:115308,cores:4};
const base=ctx.readLiveMemory({totalMB:measured.memTotalKB/1024,availMB:measured.memAvailableKB/1024,swapTotalMB:measured.swapTotalKB/1024,swapFreeMB:measured.swapFreeKB/1024,gpu:"unknown"});
assert.equal(base.totalMB,1838);assert.equal(base.mb,608);assert.equal(base.swapTotalMB,600);assert.equal(base.swapUsedMB,487);assert.equal(base.cpu,null);assert.equal(ctx.liveMemoryState(base.mb).state,"normal");
let prev=ctx.liveMemoryState(99);assert.equal(prev.state,"watch");prev=ctx.liveMemoryState(99,prev);assert.equal(prev.state,"low");assert.equal(ctx.liveMemoryState(49,prev).state,"critical");assert.equal(ctx.liveMemoryState(110,prev).state,"low");assert.equal(ctx.liveMemoryState(120,prev).state,"normal");
const now=600000,old=now-300000;
let tabs=[{id:1,active:true,lastAccessed:old},{id:2,pinned:true,lastAccessed:old},{id:3,audible:true,lastAccessed:old},{id:4,autoDiscardable:false,lastAccessed:old},{id:5,discarded:true,lastAccessed:old},{id:6,lastAccessed:old},{id:7,lastAccessed:now-10000}];
const cfg={discard:{minutes:15,onLowMemory:true},tabLimit:3};
assert.equal(ctx.liveCandidate(tabs,cfg,now,"low",-1).id,6);assert.equal(ctx.liveCandidate(tabs.filter(t=>t.id!==6),cfg,now,"critical",-1),undefined);
const playing={status:"playing",live:true,reason:"none"},buffering={status:"buffering",live:true,reason:"buffer-starved"},offline={status:"stalled",live:true,reason:"offline"};
const results=[];
for(const mode of ["stable","pressure","network","gaps","missing-counters","measured-range"]){
 let oldMon=ctx.klMonitorNew(0,true),newMon=ctx.klStoreNew(0,true),archive=[],pressure=null,events=[],n=0;
 let maxCurrent=0,maxArchive=0,previousReason="none";
 for(let t=0;t<=72*3600000;t+=30000){
  let cycle=t%3600000;
  if(mode==="gaps"&&cycle>=1800000&&cycle<2160000)continue;
  let avail=base.mb,swapFree=measured.swapFreeKB/1024;
  if(mode==="pressure"){if(cycle>=3000000&&cycle<3300000){avail=85;swapFree=50;}else if(cycle>=3300000&&cycle<3480000){avail=45;swapFree=15;}else avail=base.mb-Math.round(50*(cycle/3600000));}
  // Deterministic stress replay within the rounded measured 0.9.0 CSV extrema, not a physical 72 h run.
  if(mode==="measured-range"){avail=360+Math.floor(41*(cycle/3600000));swapFree=97+Math.floor(2*(cycle/3600000));}
  let p=mode==="network"&&cycle>=1800000&&cycle<1860000?offline:mode==="network"&&cycle>=1860000&&cycle<1920000?buffering:playing;
  if(p.reason!==previousReason&&p.reason==="offline")events=ctx.klAddEventBucket(events,"offline",t);
  if(p.reason!==previousReason&&p.reason==="none")events=ctx.klAddEventBucket(events,"resumed",t);
  previousReason=p.reason;
  let mem=ctx.readLiveMemory({availMB:mode==="missing-counters"&&cycle>=1800000&&cycle<2100000?null:avail,totalMB:measured.memTotalKB/1024,swapTotalMB:measured.swapTotalKB/1024,swapFreeMB:swapFree,cpuPercent:mode==="missing-counters"?null:mode==="pressure"&&avail<100?45:18,gpu:"unknown"});
  pressure=ctx.liveMemoryState(mem.mb,pressure);
  const a=ctx.klShouldSample(oldMon,t,pressure.state,0,p),b=ctx.klShouldSample(newMon,t,pressure.state,0,p);assert.equal(a,b);
  if(!a)continue;
  oldMon=ctx.liveMonitorSample(oldMon,mem.mb,t,1,pressure.state,0,mem,p);
  let u=ctx.klStoreSample(newMon,mem.mb,t,1,pressure.state,0,mem,p);newMon=u.state;
  if(u.rollover)archive=ctx.klStoreSeal(archive,u.seal,newMon.current.start);
  assert(archive.length<=288);assert(!("buckets" in newMon));n++;
  maxCurrent=Math.max(maxCurrent,Buffer.byteLength(JSON.stringify(newMon)));maxArchive=Math.max(maxArchive,Buffer.byteLength(JSON.stringify(archive)));
 }
 let end=72*3600000,combined=ctx.klStoreCombined(newMon,archive,end),sum=ctx.klSummary(combined,events,end);
 assert.deepEqual(sum,ctx.klSummary(oldMon,events,end));assert.deepEqual(ctx.klMemoryTrend(combined,end),ctx.klMemoryTrend(oldMon,end));assert(combined.buckets.length<=289);
 let coverage=ctx.klCoverage(combined,end);if(mode==="gaps")assert(coverage.gapCount>0);else assert.equal(coverage.gapCount,0);
 if(mode==="missing-counters")assert.equal(sum.cpuMean,null);
 results.push({mode,simulatedHours:72,samples:n,retainedSamples:sum.samples,minRamMiB:sum.ramMin,swapMaxMiB:sum.swapMax,pressureSamples:sum.pressure,offlineEvents:sum.offline,coverageGaps:coverage.gapCount,maxCurrentBytes:maxCurrent,maxArchiveBytes:maxArchive});
}
console.log("Perfil de entrada medido (no mediciones actuales):",JSON.stringify(measured),JSON.stringify(base));
console.log(JSON.stringify(results,null,2));
console.log("PASS: seis escenarios 72h simuladas, valores de RAM/swap iniciales de la LG, límites, equivalencia de resumen, datos ausentes e intervalos.");
