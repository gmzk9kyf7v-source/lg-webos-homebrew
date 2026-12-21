const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const base=path.join(__dirname,'../overlay/ext/tvtools');
const read=f=>fs.readFileSync(path.join(base,f),'utf8');
let fakeNow=Date.now();
let storageReads=[],storageWrites=[];
let localWrites=[],discarded=[],settingsData={},queried=[],current=new Map(),session={},mb=200,video=null,alarms=[],msgs=[];
const event={addListener(){}};
const chrome={
 runtime:{getURL:n=>'chrome-extension://test/'+n,onMessage:{addListener:f=>msgs.push(f)},onStartup:event},storage:{local:{get:async()=>settingsData,set:async data=>{localWrites.push({...data});Object.assign(settingsData,data)}},session:{get:async k=>{const keys=Array.isArray(k)?k:[k];storageReads.push([...keys]);return Object.fromEntries(keys.map(x=>[x,session[x]]));},set:async data=>{storageWrites.push(Object.keys(data));Object.assign(session,data)}},onChanged:event},
 tabs:{query:async()=>queried,get:async id=>current.get(id),sendMessage:async(id,msg)=>{assert.equal(msg.type,"khronlive-discard-probe");return video},discard:async id=>discarded.push(id),onCreated:event},
 windows:{onFocusChanged:event,get:async()=>({focused:true,state:"fullscreen"})},alarms:{create(){},onAlarm:{addListener:f=>alarms.push(f)}},declarativeNetRequest:{updateDynamicRules:async()=>{}}
};
const ctx=vm.createContext({chrome,console,fetch:async(url)=>({json:async()=>url.endsWith('mem.json')?{sampledAt:fakeNow,availMB:mb,totalMB:1837,swapTotalMB:600,swapFreeMB:113}:{}}),importScripts(...files){for(const f of files)vm.runInContext(read(f),ctx)},Date:class extends Date{static now(){return fakeNow}},URL,setTimeout,clearTimeout});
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
assert.equal(session.liveMemoryState.state,'low');assert.equal(session.liveMonitor,undefined);
let last=discarded.length;await alarms[0]({name:"tvtools-discard"});assert.equal(discarded.length,last);
mb=200;fakeNow+=30000;await alarms[0]({name:"tvtools-discard"});
assert.equal(session.liveMemoryState.state,"normal");assert.equal(ctx.readLiveMemory(null).swapUsedMB,null);
// Legacy monitor setting is ignored; preserve all other preferences.
settingsData={settings:{settingsVersion:5,uaMode:"custom",customUA:"my-UA",disabledSites:["example.org"],autoMonitor:true}};
let migrated=(await ctx.tvLoad()).settings;assert.equal(migrated.settingsVersion,8);assert.equal(migrated.customUA,"my-UA");assert.equal(migrated.disabledSites[0],"example.org");assert.equal(migrated.autoRecovery,true);assert.equal(migrated.immersive,true);assert.equal(migrated.autoMonitor,undefined);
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
// Routine old-client samples do not even read or write session storage.
storageReads=[];storageWrites=[];
assert.equal((await request({type:"kl-live-sample",sample:{...s,status:"playing"},recover:false})).recover,false);
assert.equal(storageReads.length,0);assert.equal(storageWrites.length,0);
assert.equal(session.klPlayback,undefined);assert.equal(session.liveMonitor,undefined);
// A failed session operation uses the same RAM-only fallback without touching local preferences.
const getSession=chrome.storage.session.get,setSession=chrome.storage.session.set;
chrome.storage.session.get=async()=>{throw Error("unavailable")};
chrome.storage.session.set=async()=>{throw Error("unavailable")};
await ctx.sessionWriteMany({fallbackA:1,fallbackB:2});let fallback=await ctx.sessionReadMany(["fallbackA","fallbackB"]);
assert.equal(fallback.fallbackA,1);assert.equal(fallback.fallbackB,2);
chrome.storage.session.get=getSession;chrome.storage.session.set=setSession;
// Only changed hardware keys are synchronized on worker wake.
await new Promise(r=>setImmediate(r));
settingsData={hardware:true,hwH264:false,lowMem:false,freeMB:300};localWrites=[];
await ctx.klStoreHardwareFlags({hardware:true,hwH264:false,lowMem:false,freeMB:300});
assert.equal(localWrites.length,0);
await ctx.klStoreHardwareFlags({hardware:true,hwH264:false,lowMem:false,freeMB:299});
assert.deepEqual(localWrites,[{freeMB:299}]);
await ctx.klStoreHardwareFlags({hardware:true,hwH264:false,lowMem:false,freeMB:299});
assert.equal(localWrites.length,1);
console.log("PASS: rollback preferences, memory hysteresis, discard cooldown, active/pinned/audible/playing protection, no periodic video telemetry, preserved session budget");
})().catch(err=>{console.error(err);process.exit(1)});
