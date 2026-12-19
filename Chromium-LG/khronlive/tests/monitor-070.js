const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const ctx=vm.createContext({Date});
for(const n of ["memory.js","summary.js","quality.js","monitor-store.js","report.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools",n),"utf8"),ctx);
let a=ctx.klMonitorNew(0,true),b=ctx.klStoreNew(0,true),archive=[];
const bytes=x=>Buffer.byteLength(JSON.stringify(x));
let oldReads=0,newReads=0,oldWrites=0,newWrites=0,count=0,rollovers=0;
const playing={status:"playing",live:true,reason:"none"},mem={swapUsedMB:100,swapTotalMB:600,cpu:17,gpu:"enabled"};
// Simulated 48 hours, same series and cadence, including pressure and discard changes.
for(let t=0;t<=48*3600000;t+=30000){
  let watch=t%3600000>=3300000,pressure=watch?"low":"normal",p=watch?{...playing,status:"stalled",reason:"buffered-stall"}:playing;
  let unloads=t>0&&t%1800000===0?1:0;
  oldReads+=bytes(a);newReads+=bytes(b);
  assert.equal(ctx.klShouldSample(a,t,pressure,unloads,p),ctx.klShouldSample(b,t,pressure,unloads,p));
  if(!ctx.klShouldSample(b,t,pressure,unloads,p))continue;
  const mb=watch?90:500,mm={...mem,cpu:watch?40:17};
  a=ctx.liveMonitorSample(a,mb,t,1,pressure,unloads,mm,p);
  let u=ctx.klStoreSample(b,mb,t,1,pressure,unloads,mm,p);b=u.state;
  if(u.rollover){newReads+=bytes(archive);archive=ctx.klStoreSeal(archive,u.seal,b.current.start);newWrites+=bytes(archive);rollovers++;}
  oldWrites+=bytes(a);newWrites+=bytes(b);count++;
  assert(!("buckets" in b));assert(archive.length<=288);
}
const end=48*3600000,combined=ctx.klStoreCombined(b,archive,end);
assert.equal(combined.buckets.length,289);assert.equal(archive.length,288);
const s1=ctx.klSummary(a,[],end),s2=ctx.klSummary(combined,[],end);
assert.deepEqual(s2,s1);assert.deepEqual(ctx.klMemoryTrend(combined,end),ctx.klMemoryTrend(a,end));
assert(newReads<oldReads*.25);assert(newWrites<oldWrites*.65);
assert(bytes(b)<1000);
console.log("SIM payload bytes",JSON.stringify({samples:count,rollovers,oldReads,newReads,oldWrites,newWrites,summaryBytes:bytes(s2),historyBytes:bytes(combined),currentBytes:bytes(b)}));
// Hot migration preserves all historical data and user start/stop choice.
a.running=false;a.stoppedBySetting=true;a.ended=end;
const migrated=ctx.klStoreMigrate(a,end);assert(migrated.changed);assert.equal(migrated.state.schema,3);assert.equal(migrated.state.running,false);assert.equal(migrated.state.ended,end);assert(migrated.state.stoppedBySetting);assert(!("buckets" in migrated.state));
assert.deepEqual(ctx.klSummary(ctx.klStoreCombined(migrated.state,migrated.archive,end),[],end),s1);
assert(ctx.klCoverage(ctx.klStoreCombined(migrated.state,migrated.archive,end),end).partial);
assert.equal(ctx.klStoreMigrate(migrated.state,end).changed,false);
// A gap is diagnosed, not interpreted as an interruption.
let g=ctx.klStoreNew(1000,true),h=[];
for(const t of [1000,121000,301000,601001,721001,1000000]){
  let u=ctx.klStoreSample(g,500,t,1,"normal",0,mem,playing);g=u.state;
  if(u.rollover)h=ctx.klStoreSeal(h,u.seal,g.current.start);
}
let cm=ctx.klStoreCombined(g,h,1100000),c=ctx.klCoverage(cm,1100000);
assert.equal(c.gapCount,2);assert.equal(c.gapMaxMs,300001);assert.equal(c.lastSampleAgeMs,100000);assert.equal(ctx.klSummary(cm,[],1100000).interruptions,0);
assert.match(ctx.klCoverageText(c),/no demuestran un corte/i);
const empty=ctx.klCoverage(ctx.klStoreCombined(null,[],100),100);assert.equal(empty.lastSampleAgeMs,null);
let rollback=ctx.klStoreSample(g,500,900000,1,"normal",0,mem,playing);assert.equal(rollback.state.current.clockBack,1);
const oldReport={format:"KhronLive-stability",formatVersion:1,appVersion:"0.6.0",resources:{samples:100,span:120,cpuMean:20,ramMin:450,swapMax:100,interruptions:2,recoveries:1},quality:{dropPercent:1.5,fps:49,observedMs:600000},url:"DO_NOT_RETURN"};
const currentReport=ctx.klBuildReport({running:true,started:0,summary:s2,trend:{state:"normal"},qualitySummary:{total:3000,dropped:30,observedMs:60000,fps:49.5,dropPercent:1},coverage:c},end);
const comp=ctx.klCompareReports(JSON.stringify(oldReport),currentReport);
assert.equal(comp.previous,"0.6.0");assert.equal(comp.current,"0.9.0");assert.equal(comp.rows.length,10);assert(!JSON.stringify(comp).includes("DO_NOT_RETURN"));assert.equal(JSON.parse(currentReport).samplingCoverage.gapCount,2);
assert.throws(()=>ctx.klCompareReports("x",currentReport));assert.throws(()=>ctx.klCompareReports(JSON.stringify({...oldReport,appVersion:"<script>"}),currentReport));
assert.throws(()=>ctx.klCompareReports(JSON.stringify({...oldReport,resources:{samples:0}}),currentReport));
assert.equal(ctx.klParseComparable(JSON.stringify({...oldReport,resources:{...oldReport.resources,cpuMean:999}})).cpuMean,null);
console.log("PASS: 48h identical summary, split archive, bounded storage, migration, gap detection, report comparison and privacy.");
