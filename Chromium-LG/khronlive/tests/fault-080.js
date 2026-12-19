const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const base=path.join(__dirname,'../overlay/ext/tvtools');
const read=f=>fs.readFileSync(path.join(base,f),'utf8');
let fakeNow=Date.now();
let storageReads=[],storageWrites=[];
let discarded=[],settingsData={},queried=[],current=new Map(),session={},mb=200,video=null,alarms=[],msgs=[];
const event={addListener(){}};
const chrome={
 runtime:{getURL:n=>'chrome-extension://test/'+n,onMessage:{addListener:f=>msgs.push(f)},onStartup:event},storage:{local:{get:async()=>settingsData,set:async()=>{}},session:{get:async k=>{const keys=Array.isArray(k)?k:[k];storageReads.push([...keys]);return Object.fromEntries(keys.map(x=>[x,session[x]]));},set:async data=>{storageWrites.push(Object.keys(data));Object.assign(session,data)}},onChanged:event},
 tabs:{query:async()=>queried,get:async id=>current.get(id),sendMessage:async()=>video,discard:async id=>discarded.push(id),onCreated:event},
 windows:{onFocusChanged:event,get:async()=>({focused:true,state:"fullscreen"})},alarms:{create(){},onAlarm:{addListener:f=>alarms.push(f)}},declarativeNetRequest:{updateDynamicRules:async()=>{}}
};
function worker(){msgs=[];alarms=[];const ctx=vm.createContext({chrome,console,fetch:async(url)=>({json:async()=>url.endsWith('mem.json')?{availMB:mb,totalMB:1837,swapTotalMB:600,swapFreeMB:113}:{}}),importScripts(...files){for(const f of files)vm.runInContext(read(f),ctx)},Date:class extends Date{static now(){return fakeNow}},URL,setTimeout,clearTimeout});
vm.runInContext(read('bg.js'),ctx);return ctx;}
let ctx=worker();

(async()=>{
settingsData={settings:{settingsVersion:7,autoMonitor:true,autoRecovery:true,profile:"live",tabLimit:0,discardMinutes:"auto"}};
current.set(1,{id:1,active:true,windowId:1});queried=[current.get(1)];
const sender={tab:{id:1},frameId:0};
const sample={status:"stalled",live:true,online:true,area:600000,playedMs:60000,attempts:1,reason:"buffered-stall",buffer:2,ready:3};
const req=(msg,frame=0)=>new Promise(resolve=>msgs.at(-1)(msg,{...sender,frameId:frame},resolve));
const recover=(frame=0)=>req({type:"kl-live-sample",sample,recover:true},frame);
const drain=()=>ctx.memorySerial;
const readSession=chrome.storage.session.get,writeSession=chrome.storage.session.set;
// Original regression: storage set fails, but reads continue to succeed with stale values.
chrome.storage.session.set=async data=>{if(Object.hasOwn(data,"klRecoveryBudget"))throw Error("write fault");return writeSession(data)};
for(let i=0;i<3;i++){assert.equal((await recover(i)).recover,false);await drain();}
assert.equal(ctx.klHealthSnapshot().recoveryDenied,3);
assert.equal(ctx.klHealthSnapshot().storageWritesFailed,1);
assert.equal(ctx.klHealthSnapshot().pendingKeys,1);
// Failed noncritical writes are visible even when the next get succeeds.
session.example=10;
chrome.storage.session.set=async()=>{throw Error("write fault")};
assert.equal(await ctx.sessionWrite("example",11),false);
assert.equal(await ctx.sessionRead("example"),11);
assert.equal(session.example,10);
chrome.storage.session.set=writeSession;
assert.equal(await ctx.sessionWrite("example",12),true);
assert.equal(await ctx.sessionRead("example"),12);
assert.equal(session.example,12);
// Restore storage. The uncertain reservation delays recovery conservatively.
fakeNow+=119999;assert.equal((await recover()).recover,false);await drain();
fakeNow+=1;assert.equal((await recover()).recover,true);await drain();
assert.equal(session.klRecoveryBudget.length,2);
fakeNow+=120000;assert.equal((await recover(1)).recover,false);await drain();
// Restart worker and retain storage: budget still enforced globally across frames and sources.
ctx=worker();
assert.equal((await recover()).recover,false);await drain();
fakeNow+=360000;
assert.equal((await recover()).recover,true);await drain();
assert.equal((await recover(1)).recover,false);await drain();
// A failed read denies recovery even after the time window expires.
fakeNow+=600001;chrome.storage.session.get=async()=>{throw Error("read fault")};
assert.equal((await recover()).recover,false);await drain();
assert(ctx.klHealthSnapshot().storageReadsFailed>0);
chrome.storage.session.get=readSession;
// Malformed or future timestamps: never silently remove the budget after a clock rollback.
session.klRecoveryBudget=["bad"];assert.equal((await recover()).recover,false);await drain();
session.klRecoveryBudget=[fakeNow+1000];assert.equal((await recover()).recover,false);await drain();
session.klRecoveryBudget=[];
const realEvent=ctx.klEventsMany;
ctx.klEventsMany=async()=>{throw Error("diagnostic fault")};
assert.equal((await recover()).recover,true);await drain();assert(ctx.klHealthSnapshot().monitorErrors>0);
ctx.klEventsMany=realEvent;
// A slow diagnostic write must occur after the response, not delay the recovery authorization.
fakeNow+=600001;
let unblock,entered=false;ctx.klEventsMany=async()=>{entered=true;await new Promise(r=>unblock=r);};
assert.equal((await recover()).recover,true);assert(entered);unblock();await drain();
ctx.klEventsMany=realEvent;
// Destructive background-tab action also requires persisted cooldown.
current.set(2,{id:2,pinned:false,audible:false,active:false,lastAccessed:fakeNow-600000});
chrome.storage.session.set=async data=>{if(Object.hasOwn(data,"liveLastDiscard"))throw Error("quota");return writeSession(data)};
assert.equal(await ctx.safeDiscard(2),false);assert.equal(discarded.length,0);
chrome.storage.session.set=writeSession;
assert((await ctx.sinceDiscard())<30000);
fakeNow+=30001;assert((await ctx.sinceDiscard())>=30000);
assert.equal(await ctx.safeDiscard(2),true);assert.deepEqual(discarded,[2]);
// Invalid memory values do not produce false pressure or combine two nonconsecutive low readings.
for(const v of [{availMB:2000,totalMB:1800},{availMB:10,totalMB:null},{availMB:-1,totalMB:1800},{availMB:"9",totalMB:1800}]){
  assert.equal(ctx.readLiveMemory(v).mb,null);
}
assert.equal(ctx.readLiveMemory({availMB:100,totalMB:1838,swapTotalMB:20.1,swapFreeMB:20.2}).swapUsedMB,null);
let pressure=ctx.liveMemoryState(90);pressure=ctx.liveMemoryState(null,pressure);assert.equal(pressure.state,"unknown");
assert.equal(ctx.liveMemoryState(90,pressure).state,"watch");
assert.equal(ctx.liveMemoryState(45,pressure).state,"critical");
// Disabled monitor + routine report: no unnecessary storage access.
settingsData.settings.autoMonitor=false;storageReads=[];storageWrites=[];
assert.equal((await req({type:"kl-live-sample",sample:{...sample,status:"playing"},recover:false})).recover,false);
await drain();assert.equal(storageReads.length,0);assert.equal(storageWrites.length,0);
// Health report contains only allowlisted numbers and its reset scope.
vm.runInContext(read("report.js"),ctx);
const health=ctx.klHealthSnapshot();
const report=JSON.parse(ctx.klBuildReport({running:false,health:{...health,secret:"PRIVATE"},summary:{}},fakeNow));
assert.equal(report.internalHealth.scope,"current-worker");assert.equal(report.internalHealth.workerStarted,health.workerStarted);
assert(!JSON.stringify(report).includes("PRIVATE"));
assert(ctx.klHealthText(health).includes("worker actual"));
console.log("PASS: fail-closed recovery, dirty session writes, global limit across worker restarts, invalid clock and RAM, discard reservation, diagnostic isolation, nonessential reads and private health report.");
})().catch(err=>{console.error(err);process.exit(1)});
