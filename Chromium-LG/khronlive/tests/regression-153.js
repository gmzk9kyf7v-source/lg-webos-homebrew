"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict"),http=require("node:http");
const E=path.join(__dirname,"../overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(E,f),"utf8"),wait=()=>new Promise(r=>setImmediate(r));
function load(ctx,...files){for(const f of files)vm.runInContext(read(f),ctx);return ctx;}
async function hls(){
 const start="#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:20\n#EXT-X-PLAYLIST-TYPE:VOD\n",segment="#EXTINF:20,\nsegment.ts\n",end="#EXT-X-ENDLIST\n";
 let body;
 const ctx=load(vm.createContext({AbortController,URL,TextDecoder,setTimeout,clearTimeout,location:{origin:"https://example.test"},fetch:async(url)=>({ok:true,status:200,url,type:"cors",redirected:false,headers:{get:n=>n==="content-type"?"application/vnd.apple.mpegurl":null},body:new Response(body).body})}),"vod-retry.js");
 for(const [label,b,ok] of [["final",start+segment+end,true],["comment",start+segment+end+"# comment\n",true],["early",start+end+segment,true],["between",start+"#EXTINF:20,\n"+end+"segment.ts\n",true],["missing segment",start+"#EXTINF:20,\n"+end,false],["unpaired URI",start+segment+end+"extra.ts\n",false],["double end",start+segment+end+end,false],["live",start+segment,false],["encrypted",start+'#EXT-X-KEY:METHOD=AES-128,URI="key"\n'+segment+end,false]]){
  body=b;assert.equal((await ctx.KLVodRetry.verify("https://media.example.test/vod.m3u8")).ok,ok,label);
 }
 const playlist="#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=12000000,RESOLUTION=1920x1080\nhigh.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=3000000,RESOLUTION=1280x720\nlow.m3u8\n";
 const server=http.createServer((q,s)=>{if(q.url==="/redirect"){s.writeHead(302,{location:"/list.m3u8"});s.end();return;}s.writeHead(200,{"content-type":"application/vnd.apple.mpegurl","etag":"original"});s.end(playlist)});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 try{
  const c={console,Response,Headers,TextDecoder,TextEncoder,setTimeout,clearTimeout,CustomEvent:class{constructor(type,o){this.type=type;this.detail=o?.detail}},location:{hostname:"example.test",pathname:"/"},performance:{getEntriesByType:()=>[]},localStorage:{getItem:()=>null},navigator:{},document:{listeners:{},addEventListener(n,f){this.listeners[n]=f},dispatchEvent(e){this.listeners[e.type]?.(e)}},fetch,addEventListener(){}};
  c.window=c;c.top=c;load(vm.createContext(c),"page.js");
  for(const suffix of ["/list.m3u8","/redirect"]){
   const url="http://127.0.0.1:"+server.address().port+suffix,native=await fetch(url),r=await c.fetch(url);
   const clones=[r,r.clone()];clones.push(clones[1].clone(),r.clone());
   for(const clone of clones){
    assert.equal(clone.url,native.url);assert.equal(clone.type,native.type);assert.equal(clone.redirected,native.redirected);
    assert.equal(new URL("low.m3u8",clone.url).pathname,"/low.m3u8");
    assert.equal(clone.headers.get("etag"),null);const t=await clone.text();assert(t.includes("low.m3u8"));assert(!t.includes("high.m3u8"));assert.throws(()=>clone.clone());
   }
   await native.text();
  }
 }finally{server.closeAllConnections?.();await new Promise(r=>server.close(r));}
 console.log("PASS HLS ENDLIST placement, pairing, encryption checks and real HTTP Fetch clone/redirect metadata");
}
async function worker(){
 let now=Date.now(),session={},stored={settings:{settingsVersion:8}},tab={id:1,active:false,pinned:false,audible:false,lastAccessed:now-120001,windowId:1,url:"https://one.example.test/"};
 let playing=false,discarded=[],probes=0,alarms=[],msgs=[],lostRead=false,fetchHang=false,injectPlaying=false,mb=250,failWrite=false,failUA=false,aborted=0,reloads=[],rules=[];
 const evt={addListener(){}},chrome={runtime:{id:"test",getURL:n=>"chrome-extension://test/"+n,onMessage:{addListener:f=>msgs.push(f)},onStartup:evt},
 storage:{local:{get:async()=>structuredClone(stored),set:async vals=>{if(failWrite&&vals.settings)throw Error("write rejected");Object.assign(stored,structuredClone(vals))}},session:{get:async ks=>Object.fromEntries(ks.map(k=>[k,session[k]])),set:async vals=>{if(injectPlaying&&Object.hasOwn(vals,"liveLastDiscard"))playing=true;Object.assign(session,vals)}},onChanged:evt},
 tabs:{query:async()=>[tab],get:async id=>({...tab,id,url:id===2?"https://two.example.test/":tab.url}),sendMessage:async()=>{probes++;return {paused:!playing}},discard:async id=>discarded.push(id),reload:async id=>reloads.push(id),onCreated:evt},
 windows:{onFocusChanged:evt,get:async()=>({focused:true,state:"fullscreen"})},alarms:{create(){},onAlarm:{addListener:f=>alarms.push(f)}},
 declarativeNetRequest:{updateDynamicRules:async r=>{if(failUA)throw Error("rules rejected");rules.push(r)}}};
 const ctx=vm.createContext({chrome,console,AbortController,fetch:async(url,opts)=>{
  if(url.endsWith("mem.json")){
   opts?.signal?.addEventListener("abort",()=>aborted++);
   if(fetchHang)return new Promise(()=>{});
   return {json:async()=>lostRead?new Promise(()=>{}):{sampledAt:now,availMB:mb,totalMB:1800}};
  }return {json:async()=>({})};
 },importScripts(...files){load(ctx,...files)},Date:class extends Date{static now(){return now}},URL,setTimeout,clearTimeout});
 load(ctx,"bg.js");await ctx.settingsSerial;
 injectPlaying=true;assert.equal(await ctx.safeDiscard(1),false);assert.equal(probes,2);assert.equal(discarded.length,0);
 playing=injectPlaying=false;assert.equal(await ctx.safeDiscard(1),true);assert.equal(discarded.length,1);
 tab.active=true;session={liveMemoryState:{low:0,state:"normal"}};mb=0;
 assert.equal(await ctx.klAuthorizeRecovery(1),false);assert.equal(session.klRecoveryBudget,undefined);
 mb=null;assert.equal(await ctx.klAuthorizeRecovery(1),false);mb=250;assert.equal(await ctx.klAuthorizeRecovery(1),true);
 lostRead=true;let done=false,later=false;const operation=alarms[0]({name:"tvtools-discard"}).then(()=>{done=true});await wait();await wait();
 await alarms[0]({name:"tvtools-discard"});assert.equal(ctx.klAlarmPending,true);const queued=ctx.queueMemory(()=>{later=true});await wait();assert.equal(later,false);
 await operation;await queued;assert(done&&later);assert.equal(ctx.klAlarmPending,false);assert.equal(aborted,1);
 lostRead=false;fetchHang=true;assert.equal((await ctx.tvMemorySample()).mb,null);assert.equal(aborted,2);fetchHang=false;
 // A fresh start plus a user preference change and two simultaneous compatibility changes.
 const sender={id:"test",url:chrome.runtime.getURL("options.html")};
 const change=(c,s=sender)=>new Promise(resolve=>{for(const l of msgs)l({type:"kl-settings-change",change:c},s,resolve)});
 const cf=(id,url)=>{for(const l of msgs)l({cfChallenge:true},{tab:{id},frameId:0,url},()=>{})};
 cf(1,tab.url);const pending=change({kind:"set",key:"maxBitrate",value:5});cf(2,"https://two.example.test/");assert.equal((await pending).ok,true);await ctx.settingsSerial;
 assert.deepEqual(stored.settings.desktopSites,["one.example.test","two.example.test"]);assert.equal(stored.settings.maxBitrate,5);assert.deepEqual(reloads,[1,2]);
 assert.equal((await change({kind:"set",key:"maxBitrate",value:3},{...sender,tab:{id:5}})).ok,false);
 assert.equal((await change({kind:"set",key:"customUA",value:"bad\r\nheader"})).ok,false);
 failUA=true;assert.equal((await change({kind:"set",key:"uaMode",value:"desktop"})).ok,false);assert.equal(stored.settings.uaMode,"iphone");failUA=false;
 failWrite=true;assert.equal((await change({kind:"set",key:"uaMode",value:"desktop"})).ok,false);assert.equal(stored.settings.uaMode,"iphone");assert(rules.at(-1).addRules.length>0);
 failWrite=false;assert.equal((await change({kind:"set",key:"uaMode",value:"desktop"})).ok,true);assert.equal(stored.settings.uaMode,"desktop");
 console.log("PASS fresh RAM, stalled fetch/JSON deadlines, final playback probe, concurrent mutations, sender validation and UA rollback");
}
async function settings(){
 let writes=0,fail=true,stored;
 class El{constructor(){this.children=[];this.dataset={};this.classList={add(){}}}appendChild(e){this.children.push(e)}setAttribute(){}addEventListener(n,f){this[n]=f}querySelector(){return null}}
 const status=new El(),ctx=load(vm.createContext({document:{createElement:()=>new El(),getElementById:()=>status},chrome:{runtime:{sendMessage:async msg=>{writes++;if(fail)throw Error("storage");stored=ctx.tvApplyChange(stored,msg.change);return {ok:true,settings:stored}}},storage:{local:{get:async()=>({settings:stored})}}}}),"settings.js","ui.js");
 stored={...ctx.TV_DEFAULTS};let state={settings:{...stored},hardware:true,hwH264:false,lowMem:false},root=new El();ctx.tvRender(root,state,{});
 const find=(e,g,v)=>e.dataset.group===g&&e.dataset.value===v?e:e.children.map(c=>find(c,g,v)).find(Boolean);
 const btn=find(root,"maxBitrate","5");await btn.click();assert.equal(writes,1);assert.equal(state.settings.maxBitrate,8);assert.equal(stored.maxBitrate,8);assert.match(status.textContent,/No se pudieron/);
 fail=false;await btn.click();assert.equal(writes,2);assert.equal(stored.maxBitrate,5);assert.equal(state.settings.maxBitrate,5);assert.match(status.textContent,/guardados/);
 stored={...stored,disabledSites:"example.test",desktopSites:["good.test",1,null,"bad space"],customUA:17,autoRecovery:"false",maxRes:"invalid",unknownField:"retain"};
 const val=(await ctx.tvLoad()).settings;assert.equal(val.disabledSites.length,0);assert.deepEqual(Array.from(val.desktopSites),["good.test"]);assert.equal(val.customUA,"");assert.equal(val.maxRes,"auto");assert.equal(val.unknownField,"retain");assert.equal(val.maxBitrate,5);assert(ctx.tvEffective(val,true,"example.test",false,false).enabled);assert.equal(stored.disabledSites,"example.test");
 console.log("PASS failed UI write and retry, invalid individual fields normalized without disk writes");
}
async function backup(){
 const els={};for(const id of ["backupText","backupStatus","backupApply","backupFile","backupPrepare","backupSave"])els[id]={value:"",textContent:"",disabled:false};
 let stored={},pendingLoad=null,nextDelay=false;
 const ctx=load(vm.createContext({document:{getElementById:id=>els[id]}}),"settings.js","backup.js");
 ctx.tvLoad=()=>nextDelay?new Promise(r=>pendingLoad=r):Promise.resolve({settings:stored});
 ctx.tvChange=async c=>{stored=ctx.tvApplyChange(stored,c);return stored;};
 load(ctx,"backup-ui.js");const data=n=>JSON.stringify({format:"KhronLive-TV-Tools",version:1,settings:{maxBitrate:n}});
 els.backupText.value=data(5);await els.backupApply.onclick();assert.match(els.backupStatus.textContent,/Pulsa Confirmar/);
 nextDelay=true;const confirming=els.backupApply.onclick();els.backupText.value=data(12);els.backupText.oninput();pendingLoad({settings:stored});await confirming;
 assert.equal(stored.maxBitrate,undefined);assert.match(els.backupStatus.textContent,/cambió/);
 nextDelay=false;await els.backupApply.onclick();await els.backupApply.onclick();assert.equal(stored.maxBitrate,12);
 console.log("PASS changed backup confirmation rejected; revalidated import accepted");
}
function nested(){
 let listener;const video={paused:false},audio={paused:false},deep={querySelectorAll:s=>s==="video"?[video]:s==="audio"?[audio]:[]},middle={querySelectorAll:s=>s==="iframe"?[{contentDocument:deep}]:[]},frames=[{contentDocument:middle}];
 const doc={querySelectorAll:s=>s==="iframe"?frames:[],addEventListener(){},dispatchEvent(){},visibilityState:"visible"};
 load(vm.createContext({document:doc,window:{},location:{hostname:"example.test"},navigator:{},performance:{getEntriesByType:()=>[]},localStorage:{},chrome:{runtime:{onMessage:{addListener:f=>listener=f}},storage:{onChanged:{addListener(){}}}},tvLoad:()=>new Promise(()=>{})}),"bridge.js");
 const probe=()=>{let reply;listener({type:"khronlive-discard-probe"},null,r=>reply=r);return reply;};
 assert.equal(probe().paused,false);video.paused=true;assert.equal(probe().paused,false);audio.paused=true;assert.equal(probe().paused,true);
 frames.push({contentDocument:null});assert.equal(probe().paused,false);frames.length=0;assert.equal(probe(),null);
 console.log("PASS recursively detects nested video/audio and protects inaccessible frames");
}
(async()=>{for(const f of [hls,worker,settings,backup,nested])await f()})().catch(e=>{console.error(e);process.exit(1)});
