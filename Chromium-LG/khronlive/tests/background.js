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
const ctx=vm.createContext({chrome,console,fetch:async(url)=>({json:async()=>url.endsWith('mem.json')?{availMB:mb,totalMB:1837,swapTotalMB:600,swapFreeMB:113}:{}}),importScripts(...files){for(const f of files)vm.runInContext(read(f),ctx)},Date:class extends Date{static now(){return fakeNow}},URL,setTimeout,clearTimeout});
vm.runInContext(read('bg.js'),ctx);
(async()=>{
settingsData={settings:{settingsVersion:3,uaMode:"tv"}};
assert.equal((await ctx.tvLoad()).settings.uaMode,"iphone");
settingsData={settings:{settingsVersion:4,uaMode:"tv",darkMode:"off",blockAds:"on"}};
const old=(await ctx.tvLoad()).settings;assert.equal(old.uaMode,"tv");assert.equal(old.darkMode,undefined);assert.equal(old.blockAds,undefined);
let pressure=ctx.liveMemoryState(90);assert.equal(pressure.state,'watch');
pressure=ctx.liveMemoryState(90,pressure);assert.equal(pressure.state,'low');
pressure=ctx.liveMemoryState(110,pressure);assert.equal(pressure.state,'low');
pressure=ctx.liveMemoryState(130,pressure);assert.equal(pressure.state,'normal');
assert.equal(ctx.liveMemoryState(40,pressure).state,'critical');
assert.equal(ctx.liveMemoryState(null,pressure).state,'unknown');
const now=Date.now();
queried=[{id:1,active:true,lastAccessed:now},{id:2,pinned:true,lastAccessed:now-120000},{id:3,audible:true,lastAccessed:now-120000},{id:4,lastAccessed:now-180000},{id:5,lastAccessed:now-2000}];
current=new Map(queried.map(t=>[t.id,t]));
await ctx.enforceTabLimit({tabLimit:3},5);assert.deepEqual(discarded,[4]);
session.liveLastDiscard=0;discarded=[];current.set(4,{...queried[3],active:true});
await ctx.enforceTabLimit({tabLimit:3},5);assert.deepEqual(discarded,[]);
current.set(4,queried[3]);video={paused:false};
await ctx.enforceTabLimit({tabLimit:3},5);assert.deepEqual(discarded,[]);
video=null;
settingsData={settings:{settingsVersion:5,tabLimit:0,discardMinutes:"auto"}};
mb=90;
await alarms[0]({name:"tvtools-discard"});assert.deepEqual(discarded,[]);
await alarms[0]({name:"tvtools-discard"});assert.deepEqual(discarded,[4]);
assert.equal(session.liveMemoryState.state,'low');assert(session.liveMonitor.running&&session.liveMonitor.auto);
let last=discarded.length;await alarms[0]({name:"tvtools-discard"});assert.equal(discarded.length,last);
function monitor(type){return new Promise(resolve=>msgs.at(-2)({type},{url:"chrome-extension://test/popup.html"},resolve))}
mb=200;let m=await monitor("live-monitor-start");assert(m.running&&m.summary.samples===1&&m.last);assert.equal(m.last.swapUsed,487);assert.equal(m.last.swapTotal,600);assert.equal(ctx.readLiveMemory(null).swapUsedMB,null);assert.equal(ctx.readLiveMemory({swapTotalMB:20,swapFreeMB:22}).swapUsedMB,null);
fakeNow+=30000;await alarms[0]({name:"tvtools-discard"});m=await monitor("live-monitor-get");assert.equal(m.summary.samples,2);
m=await monitor("live-monitor-stop");assert(!m.running);
await alarms[0]({name:"tvtools-discard"});assert.equal((await monitor("live-monitor-get")).summary.samples,2);
let ring=ctx.klMonitorNew(0,true);
for(let i=0;i<3000;i++)ring=ctx.liveMonitorSample(ring,150,i*30000,1,"normal",0);
assert.equal(ring.buckets.length,289);assert(!JSON.stringify(ring).includes("url"));
// New monitor starts automatically, preserves profile and limits automatic recoveries globally.
settingsData={settings:{settingsVersion:5,uaMode:"custom",customUA:"my-UA",disabledSites:["example.org"],autoMonitor:true}};
let migrated=(await ctx.tvLoad()).settings;assert.equal(migrated.settingsVersion,7);assert.equal(migrated.customUA,"my-UA");assert.equal(migrated.disabledSites[0],"example.org");assert.equal(migrated.autoRecovery,true);assert.equal(migrated.immersive,true);
current.set(1,{id:1,active:true,windowId:1});
let sender={tab:{id:1},frameId:0};
function request(msg){return new Promise(resolve=>msgs.at(-1)(msg,sender,resolve))}
assert.equal((await request({type:"kl-fullscreen"})).fullscreen,true);
// Simultaneous frames share one async lookup; sequential calls must see the latest window state.
const savedGet=chrome.windows.get;let fullLookups=0,fullState="fullscreen";
chrome.windows.get=async()=>{fullLookups++;return {focused:true,state:fullState}};
const results=await Promise.all(Array.from({length:8},()=>request({type:"kl-fullscreen"})));
assert(results.every(x=>x.fullscreen===true));assert.equal(fullLookups,1);
fullState="normal";assert.equal((await request({type:"kl-fullscreen"})).fullscreen,false);assert.equal(fullLookups,2);
chrome.windows.get=async()=>{throw Error("window closed")};assert.equal((await request({type:"kl-fullscreen"})).fullscreen,false);
chrome.windows.get=savedGet;assert.equal((await request({type:"kl-fullscreen"})).fullscreen,true);
assert.equal(ctx.klFullscreenPending.size,0);

let s={status:"stalled",live:true,online:true,area:600000,playedMs:60000,attempts:1,reason:"buffered-stall",buffer:2,ready:3};
assert.equal((await request({type:"kl-live-sample",sample:{...s,online:false},recover:true})).recover,false);
assert.equal((await request({type:"kl-live-sample",sample:{...s,reason:"buffer-starved",buffer:0},recover:true})).recover,false);
assert.equal((await request({type:"kl-live-sample",sample:s,recover:true})).recover,true);
assert.equal((await request({type:"kl-live-sample",sample:s,recover:true})).recover,false);
current.set(1,{id:1,active:false,windowId:1});
assert.equal((await request({type:"kl-live-sample",sample:s,recover:true})).recover,false);
// Read new quality stats through the actual message listener. Recovery logic remains unchanged.
current.set(1,{id:1,active:true,windowId:1});
queried=[current.get(1)];
await monitor("live-monitor-start");
let playing={status:"playing",live:true,online:true,area:600000,playedMs:60000,attempts:0,reason:"none",buffer:5,ready:3};
await request({type:"kl-live-sample",sample:playing,recover:false});
fakeNow+=60000;
await request({type:"kl-live-sample",sample:{...playing,quality:{total:3000,dropped:30,ms:60000,n:6,level:"normal"},timing:{kind:"source-change",ms:2100}},recover:false});
m=await monitor("live-monitor-get");assert.equal(m.qualitySummary.total,3000);assert.equal(m.qualitySummary.dropPercent,1);assert.equal(m.qualitySummary.changes,1);
await monitor("live-monitor-stop");fakeNow+=60000;
await request({type:"kl-live-sample",sample:{...playing,quality:{total:3000,dropped:0,ms:60000,n:6,level:"normal"}},recover:false});
m=await monitor("live-monitor-get");assert.equal(m.qualitySummary.total,3000);
await monitor("live-monitor-start");m=await monitor("live-monitor-get");assert.equal(m.qualitySummary.total,0);
assert(!("buckets" in m));assert(!("events" in m));assert(!("eventBuckets" in m));assert(m.coverage);
assert.equal(session.liveMonitor.schema,3);assert(!("buckets" in session.liveMonitor));
// A 30-second alarm in the same interval reads no sealed monitor history.
storageReads=[];await alarms[0]({name:"tvtools-discard"});assert(!storageReads.some(keys=>keys.includes("klMonitorArchive")));
let oldSession=ctx.klMonitorNew(fakeNow-600000,true);
oldSession=ctx.liveMonitorSample(oldSession,180,fakeNow-600000,1,"normal",0);
oldSession=ctx.liveMonitorSample(oldSession,200,fakeNow-300000,1,"normal",0);
oldSession.running=false;oldSession.ended=fakeNow-200000;oldSession.stoppedBySetting=false;
session.liveMonitor=oldSession;session.klEvents=[{kind:"offline",at:fakeNow-300000}];session.klEventBuckets=ctx.klAddEventBucket([],"offline",fakeNow-300000);
m=await monitor("live-monitor-get");assert(!m.running);assert.equal(m.summary.samples,2);assert.equal(m.summary.ramMin,180);assert.equal(m.summary.offline,1);assert.equal(m.lastEvent.kind,"offline");assert.equal(session.liveMonitor.schema,3);assert.equal(session.klMonitorArchive.length,1);
assert(!("buckets" in m));assert(!("klMonitorArchive" in m));
// A failed session operation uses the same RAM-only fallback without touching local preferences.
const getSession=chrome.storage.session.get,setSession=chrome.storage.session.set;
chrome.storage.session.get=async()=>{throw Error("unavailable")};
chrome.storage.session.set=async()=>{throw Error("unavailable")};
await ctx.sessionWriteMany({fallbackA:1,fallbackB:2});let fallback=await ctx.sessionReadMany(["fallbackA","fallbackB"]);
assert.equal(fallback.fallbackA,1);assert.equal(fallback.fallbackB,2);
chrome.storage.session.get=getSession;chrome.storage.session.set=setSession;
console.log("PASS: rollback preferences, memory hysteresis, discard cooldown, active/pinned/audible/playing protection, monitoring start/stop, bounded RAM history");
})().catch(err=>{console.error(err);process.exit(1)});
