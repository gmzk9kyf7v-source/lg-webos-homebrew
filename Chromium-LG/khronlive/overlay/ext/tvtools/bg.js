// TV Tools background worker: hardware-video flag from the launcher, the user agent rule, tab unloading, the tab
// limit and the screen saver setting.
"use strict";
importScripts("settings.js", "memory.js", "quality.js", "monitor-store.js", "summary.js");

// run.sh writes hw.json next to this file: {"hardware": true} when the TV's hardware decoder is in use, plus
// "h264": true when it decodes only H.264 (webOS 4, NDL API 1), and "lowmem" / "freeMB": whether the TV had less than
// 200 MB free when the browser started (Lite mode "Auto" is then on) and how much.
fetch(chrome.runtime.getURL("hw.json"))
  .then(function (r) { return r.json(); })
  .then(function (j) {
    return chrome.storage.local.set({ hardware: j.hardware !== false, hwH264: j.h264 === true, lowMem: j.lowmem === true,
                                      freeMB: typeof j.freeMB === "number" ? j.freeMB : null });
  })
  .catch(function () { return chrome.storage.local.set({ hardware: true, hwH264: false, lowMem: false, freeMB: null }); });

// USER AGENT for network requests (page.js covers navigator.userAgent). One dynamic rule: the TV or custom user
// agent on every request, except to and from the sites set to "desktop version". Client hints that would still say
// "Chromium on Linux" are removed so sites see one consistent browser.
var UA_RULE = 1, GOOGLE_RULE = 2;
var ALL_TYPES = ["main_frame", "sub_frame", "stylesheet", "script", "image", "font", "object", "xmlhttprequest",
  "ping", "csp_report", "media", "websocket", "webtransport", "webbundle", "other"];

function applyUserAgent(s) {
  var ua = tvUserAgent(s);
  var rules = [];
  if (ua) {
    // Cloudflare's challenge frames keep Chromium's own user agent, the one they see in navigator (page.js does not
    // run there): a header that differs from navigator fails the challenge.
    var condition = { resourceTypes: ALL_TYPES, excludedRequestDomains: ["challenges.cloudflare.com"] };
    if (s.desktopSites && s.desktopSites.length) {
      condition.excludedRequestDomains = condition.excludedRequestDomains.concat(s.desktopSites);
      condition.excludedInitiatorDomains = s.desktopSites.slice();
    }
    rules.push({
      id: UA_RULE, priority: 1, condition: condition,
      action: {
        type: "modifyHeaders",
        requestHeaders: [
          { header: "user-agent", operation: "set", value: ua },
          { header: "sec-ch-ua", operation: "remove" },
          { header: "sec-ch-ua-mobile", operation: "remove" },
          { header: "sec-ch-ua-platform", operation: "remove" },
          { header: "sec-ch-ua-full-version-list", operation: "remove" },
          { header: "sec-ch-ua-platform-version", operation: "remove" }
        ]
      }
    });
  }
  // Google search (2026-11-05): with the TV user agent Google drops udm=14, so its "Web" filter (and
  // tenbluelinks.org) didn't work. A higher-priority allow rule keeps the UA rule off Google's own hosts.
  if (ua && s.googleDesktop !== false) {
    rules.push({
      id: GOOGLE_RULE, priority: 2, action: { type: "allow" },
      condition: { regexFilter: "^https?://([^./]+\\.)*google\\.[a-z]{2,3}(\\.[a-z]{2})?(:[0-9]+)?/", resourceTypes: ALL_TYPES }
    });
  }
  return chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: [UA_RULE, GOOGLE_RULE], addRules: rules })
    .catch(function (e) { console.warn("TV Tools: user agent rule", e); });
}

// Live mode: at most one discard per cycle. Never close tabs, and re-check status after asynchronous work.
var memorySerial=Promise.resolve(), memoryFallback={};
// Group only independent session keys. The same serial queue still controls protection and recovery.
function sessionReadMany(keys){
  var fallback=()=>Object.fromEntries(keys.map(k=>[k,memoryFallback[k]]));
  if(chrome.storage.session&&chrome.storage.session.get)
    return chrome.storage.session.get(keys).then(r=>r,fallback);
  return Promise.resolve(fallback());
}
function sessionRead(key){
  return sessionReadMany([key]).then(r=>r[key]);
}
function sessionWriteMany(values){
  Object.assign(memoryFallback,values);
  if(chrome.storage.session&&chrome.storage.session.set)
    return chrome.storage.session.set(values).catch(()=>{});
  return Promise.resolve();
}
function sessionWrite(key,value){return sessionWriteMany({[key]:value});}
async function sinceDiscard() { return Date.now()-(Number(await sessionRead("liveLastDiscard"))||0); }
async function recordDiscard() { await sessionWrite("liveLastDiscard",Date.now()); }
function deadline(p,ms) {
  return new Promise(resolve=>{
    var id=setTimeout(()=>resolve(null),ms);
    Promise.resolve(p).then(v=>{clearTimeout(id);resolve(v)},()=>{clearTimeout(id);resolve(null)});
  });
}
function canDiscard(t) {
  return t&&!t.active&&!t.pinned&&!t.audible&&!t.discarded&&t.autoDiscardable!==false&&
    Number.isFinite(t.lastAccessed)&&Date.now()-t.lastAccessed>60000;
}
async function safeDiscard(id) {
  try {
    var t=await chrome.tabs.get(id);
    if(!canDiscard(t))return false;
    // A silent video can be playing even when tab.audible is false; leave a known playing video alone.
    var v=await deadline(chrome.tabs.sendMessage(id,{type:"khronlive-stats"},{frameId:0}),350);
    if(v&&!v.paused)return false;
    t=await chrome.tabs.get(id);if(!canDiscard(t))return false;
    await chrome.tabs.discard(id);return true;
  } catch(e){return false;}
}
function queueMemory(fn) {
  memorySerial=memorySerial.catch(()=>{}).then(fn).catch(()=>{});
  return memorySerial;
}
function enforceTabLimit(s,newTabId) {
  if(!(Number(s.tabLimit)>0))return;
  return queueMemory(async function(){
    if(await sinceDiscard()<30000)return;
    var tabs=await chrome.tabs.query({});
    var t=liveCandidate(tabs,{discard:{minutes:0,onLowMemory:false},tabLimit:s.tabLimit},Date.now(),"normal",newTabId);
    if(t&&await safeDiscard(t.id))await recordDiscard();
  });
}

// CLOUDFLARE CHALLENGE (bridge.js): a site that got the TV or custom user agent switches to the Desktop version and
// the tab reloads, once. Cloudflare's clearance only works with the user agent the challenge ran with.
chrome.runtime.onMessage.addListener(function (msg, sender) {
  if (!msg || msg.cfChallenge !== true || !sender.tab || sender.frameId !== 0 || !sender.url) return;
  var host;
  try { host = new URL(sender.url).hostname; } catch (e) { return; }
  tvLoad().then(function (r) {
    var s = r.settings;
    if (!host || !tvEffective(s, r.hardware, host, r.hwH264).ua) return;   // already Chromium's own user agent
    s.desktopSites = (s.desktopSites || []).concat([host]);
    return applyUserAgent(s)
      .then(function () { return tvSave(s); })
      .then(function () { return chrome.tabs.reload(sender.tab.id); });
  }).catch(function (e) { console.warn("TV Tools: Cloudflare challenge", e); });
});

// SCREEN SAVER (2.6.0, issue #45): "Off" keeps the TV's screen saver away while the browser is in front. The launcher's
// screen saver guard reads keepscreen.json ({"keepScreenOn": true|false}; run.sh links it into this folder and sets it
// from the saved setting when the browser starts). While the browser runs, TV Tools changes it through the launcher,
// which Chrome starts as this extension's native messaging host. Checked when the worker starts, when the setting
// changes and with every unload check (30 s); after a failed message, again after 5 minutes.
// Only while the browser is in front: on webOS 4 and 5 the browser keeps running behind another app (Live TV, ...),
// and "Off" must not keep the screen saver away from that app. Its window then has no focus (Beanjar 4.4.3 and 5,
// 2026-12-03), so the focus change runs the check again. A window without focus counts only after 20 s: at every start
// the worker ran before the window had focus and turned Off off for 20-25 s (1.1.24 on Beanjar 4.4.3-10.3.2).
// The checks run one after another: the focus check of a start overtook that first one and saw nothing to change.
var TV_HOST = "io.github.sarahahzub.tvtools", hostFailedAt = 0, TV_UNFOCUSED_MS = 20000;
var unfocusedSince = 0, syncChain = Promise.resolve(), recheck = 0;
function browserInFront() {
  return chrome.windows.getAll({}).then(function (ws) {
    if (ws.some(function (w) { return w.focused; })) { unfocusedSince = 0; return true; }
    if (!unfocusedSince) unfocusedSince = Date.now();
    if (Date.now() - unfocusedSince >= TV_UNFOCUSED_MS) return false;
    clearTimeout(recheck);   // look again when the 20 s are over (the 30 s alarm may come later)
    recheck = setTimeout(function () { tvLoad().then(function (r) { syncScreenSaver(r.settings); }); },
                         TV_UNFOCUSED_MS - (Date.now() - unfocusedSince) + 500);
    return true;
  }).catch(function () { return true; });
}
function syncScreenSaver(s) {
  syncChain = syncChain.then(function () {
    if (s.screenSaver !== "off") return syncKeepScreen(false);
    return browserInFront().then(syncKeepScreen);
  });
  return syncChain;
}
function syncKeepScreen(want) {
  return fetch(chrome.runtime.getURL("keepscreen.json"), { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (j) { return j.keepScreenOn === true; }, function () { return null; })
    .then(function (have) {
      if (have === want || (have === null && !want)) return;   // no file and nothing to keep away: nothing to do
      if (hostFailedAt && Date.now() - hostFailedAt < 300000) return;
      return chrome.runtime.sendNativeMessage(TV_HOST, { keepScreenOn: want }).then(function (r) {
        if (!r || r.keepScreenOn !== want) throw new Error(JSON.stringify(r));
        hostFailedAt = 0;
      });
    })
    .catch(function (e) { hostFailedAt = Date.now(); console.warn("TV Tools: screen saver setting", e); });
}

tvLoad().then(function (r) { applyUserAgent(r.settings); syncScreenSaver(r.settings); });
chrome.runtime.onStartup.addListener(function () {
  tvLoad().then(function (r) { syncScreenSaver(r.settings); });
});
chrome.windows.onFocusChanged.addListener(function () {
  tvLoad().then(function (r) { syncScreenSaver(r.settings); });
});
chrome.storage.onChanged.addListener(function (c, area) {
  if (area !== "local" || !c.settings) return;
  var s = Object.assign({}, TV_DEFAULTS, c.settings.newValue || {});
  var old = Object.assign({}, TV_DEFAULTS, c.settings.oldValue || {});
  if (["uaMode","customUA","desktopSites","googleDesktop"].some(function(k){return JSON.stringify(s[k])!==JSON.stringify(old[k]);})) applyUserAgent(s);
  if (s.tabLimit !== old.tabLimit) enforceTabLimit(s, -1);
  hostFailedAt = 0;   // a change by the user is always tried
  syncScreenSaver(s);
});
chrome.tabs.onCreated.addListener(function (tab) {
  tvLoad().then(function (r) { enforceTabLimit(r.settings, tab.id); });
});

// TAB UNLOADING, every 30 s: tabs not used for the set minutes. With "Auto" (2.5.0): when the TV has less than
// TV_LOW_MEMORY_MB available, the least recently used background tab (one per check; all tabs share one renderer, so
// this frees memory before webOS closes the app or the memory guard ends that renderer and every tab with it), and
// every tab unused for 30 minutes (10 while Lite mode is on). Never the visible tab, a tab playing sound, a pinned tab, or one already unloaded.
// MemAvailable from run.sh (mem.json, every 5 s). chrome.system.memory is no use here: on Linux it reports
// MemFree + Cached, about 1 GB on a 1.2 GB TV with 150 MB available.
function tvMemorySample() {
  return fetch(chrome.runtime.getURL("mem.json"), { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(readLiveMemory)
    .catch(function () { return readLiveMemory(null); });
}

// Read only the small current record. Migrate a hot schema-2 session without resetting its statistics.
async function klLoadMonitor(settings,now,create){
  var original=await sessionRead("liveMonitor"),m=klStoreMigrate(original,now),mon=m.state;
  if(m.changed){
    var data={liveMonitor:mon,klMonitorArchive:m.archive,klMonitorRunning:!!mon.running};
    if(original.schema!==2)Object.assign(data,{klEvents:[],klEventBuckets:[],klQualityHistory:[],klQualityCurrent:null});
    await sessionWriteMany(data);
  }
  if(!mon&&create&&settings.autoMonitor!==false){
    mon=klStoreNew(now,true);
    await sessionWriteMany({liveMonitor:mon,klMonitorArchive:[],klMonitorRunning:true,klEvents:[],klEventBuckets:[]});
  }
  return mon;
}
async function klSaveSample(mon,mb,now,loaded,pressure,unloads,mem,playback){
  var result=klStoreSample(mon,mb,now,loaded,pressure,unloads,mem,playback),values={liveMonitor:result.state};
  if(result.rollover)values.klMonitorArchive=klStoreSeal(await sessionRead("klMonitorArchive"),result.seal,result.state.current.start);
  await sessionWriteMany(values);
  return result.state;
}
function klFreshMonitor(now,auto){
  var mon=klStoreNew(now,auto);
  return {liveMonitor:mon,klMonitorArchive:[],klMonitorRunning:true,klEvents:[],klEventBuckets:[],klQualityHistory:[],klQualityCurrent:null};
}
// Same 30-second protection alarm. Only the small diagnostic record is read each cycle.
chrome.alarms.create("tvtools-discard", { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener(function (alarm) {
  if (alarm.name !== "tvtools-discard") return;
  return queueMemory(async function(){
    var r=await tvLoad();
    syncScreenSaver(r.settings);
    var d=tvDiscard(r.settings,r.lowMem);
    var mon=await klLoadMonitor(r.settings,Date.now(),true);
    if(mon&&mon.running&&mon.auto&&r.settings.autoMonitor===false){
      mon={...mon,running:false,stoppedBySetting:true,ended:Date.now()};
      await sessionWriteMany({liveMonitor:mon,klMonitorRunning:false,klPlayback:null});
    }
    if(mon&&mon.stoppedBySetting&&r.settings.autoMonitor!==false){
      var reset=klFreshMonitor(Date.now(),true);mon=reset.liveMonitor;await sessionWriteMany(reset);
    }
    if (d.minutes<=0&&!d.onLowMemory&&!(Number(r.settings.tabLimit)>0)&&!(mon&&mon.running))return;
    var res=await Promise.all([chrome.tabs.query({}),tvMemorySample(),sessionRead("liveMemoryState")]);
    var tabs=res[0],mem=res[1],mb=mem.mb,state=liveMemoryState(mb,res[2]);
    // Do not write unchanged pressure state on every alarm.
    if(!res[2]||state.state!==res[2].state||state.low!==res[2].low)await sessionWrite("liveMemoryState",state);
    var victim=liveCandidate(tabs,{discard:d,tabLimit:r.settings.tabLimit},Date.now(),state.state,-1),did=0;
    if(victim&&await sinceDiscard()>=30000&&await safeDiscard(victim.id)){await recordDiscard();did=1;}
    if(mon&&mon.running){
      var playback=await klActivePlayback(tabs),now=Date.now();
      if(klShouldSample(mon,now,state.state,did,playback))
        await klSaveSample(mon,mb,now,tabs.filter(t=>!t.discarded).length-did,state.state,did,mem,playback);
    }
  });
});
// No history arrays leave the worker. On-demand summary generation only.
async function klMonitorReply(mon,now){
  var end=mon&&mon.running?now:mon&&mon.ended||now;
  var values=await sessionReadMany(["klMonitorArchive","klEvents","klEventBuckets","klQualityHistory","klQualityCurrent","klPlayback"]);
  var combined=klStoreCombined(mon,values.klMonitorArchive,end);
  var events=Array.isArray(values.klEvents)?values.klEvents:[];
  return {schema:3,running:!!(mon&&mon.running),started:mon&&mon.started!==undefined?mon.started:null,ended:mon&&mon.ended!==undefined?mon.ended:null,last:mon&&mon.last||null,
    playback:mon&&mon.running?await klActivePlayback(null,values.klPlayback):null,lastEvent:events.length?events[events.length-1]:null,
    summary:klSummary(combined,values.klEventBuckets||[],end),trend:klMemoryTrend(combined,end),
    coverage:klCoverage(combined,end),qualitySummary:klQualityCombined(values.klQualityHistory,values.klQualityCurrent,end)};
}
// Only requests from our own extension pages; no telemetry and no browser/player restart.
chrome.runtime.onMessage.addListener(function(msg,sender,reply){
  if(!msg||!["live-monitor-get","live-monitor-start","live-monitor-stop"].includes(msg.type))return;
  if(!sender||!sender.url||!sender.url.startsWith(chrome.runtime.getURL("")))return;
  queueMemory(async function(){
    try {
      var mon=await klLoadMonitor((await tvLoad()).settings,Date.now(),msg.type==="live-monitor-get");
      if(msg.type==="live-monitor-start"){
        var reset=klFreshMonitor(Date.now(),false);
        var values=await Promise.all([tvMemorySample(),chrome.tabs.query({}),sessionRead("liveMemoryState")]);
        var mem=values[0],tabs=values[1],state=values[2];
        mon=klStoreSample(reset.liveMonitor,mem.mb,Date.now(),tabs.filter(t=>!t.discarded).length,state?state.state:"unknown",0,mem).state;
        reset.liveMonitor=mon;await sessionWriteMany(reset);
      }else if(msg.type==="live-monitor-stop"&&mon){
        mon={...mon,running:false,stoppedBySetting:false,ended:Date.now()};
        await sessionWriteMany({liveMonitor:mon,klMonitorRunning:false,klPlayback:null});
      }
      reply(await klMonitorReply(mon,Date.now()));
    } catch(e) { try{reply(null)}catch(ignored){} }
  });
  return true;
});


// Recovery authorization stays in the extension worker. All telemetry is bounded and session-only.
function klNumber(v,max){return Number.isFinite(v)&&v>=0&&v<=max?v:null;}
function klCleanSample(s){
  if(!s||!["playing","waiting","buffering","stalled","frame-watch","paused","seeking"].includes(s.status))return null;
  return {status:s.status,live:s.live===true,playedMs:klNumber(s.playedMs,1e12),interruptions:klNumber(s.interruptions,1e6),attempts:klNumber(s.attempts,2),
    frames:klNumber(s.frames,1e12),dropped:klNumber(s.dropped,1e12),buffer:klNumber(s.buffer,86400),
    width:klNumber(s.width,16384),height:klNumber(s.height,16384),area:klNumber(s.area,1e9),
    online:s.online===true,reason:["none","offline","media-error","frames","buffered-stall","buffer-starved"].includes(s.reason)?s.reason:"none",ready:klNumber(s.ready,4),rtt:klNumber(s.rtt,60000),downlink:klNumber(s.downlink,1e5),quality:s.live===true?klQualityClean(s.quality):null,timing:s.live===true?klTimingClean(s.timing):null};
}
// Combine simultaneous event changes into one pair of reads/writes. No extra polling.
async function klEventsMany(kinds,now,extra){
  extra=extra||{};
  if(!kinds.length){if(Object.keys(extra).length)await sessionWriteMany(extra);return;}
  var values=await sessionReadMany(["klEvents","klEventBuckets"]);
  var events=Array.isArray(values.klEvents)?values.klEvents:[],buckets=values.klEventBuckets||[];
  for(var kind of kinds){events=events.slice(-31);events.push({kind:kind,at:now});buckets=klAddEventBucket(buckets,kind,now);}
  await sessionWriteMany({...extra,klEvents:events,klEventBuckets:buckets});
}
async function klEvent(kind,now){return klEventsMany([kind],now);}
async function klRecordQuality(sample,now){
  if(!sample.live||(!sample.quality&&!sample.timing))return;
  var start=Math.floor(now/300000)*300000,current=await sessionRead("klQualityCurrent");
  if(current&&current.start!==start){
    // Commit a sealed bucket once every five minutes; only the small current bucket changes per report.
    var a=klQualityHistoryAppend(await sessionRead("klQualityHistory"),current,start);
    await sessionWriteMany({klQualityHistory:a,klQualityCurrent:klQualityBucket(start,sample.quality,sample.timing,null)});
    return;
  }
  await sessionWrite("klQualityCurrent",klQualityBucket(start,sample.quality,sample.timing,current));
}
var KL_FRESH_MS=75000;
async function klActivePlayback(tabs,record){
  try{
    var p=arguments.length>1?record:await sessionRead("klPlayback");if(!p||Date.now()-p.at>=KL_FRESH_MS||Date.now()<p.at)return null;
    // Reuse the alarm's all-tabs query if exactly one active tab exists; otherwise keep the old current-window lookup.
    var a=tabs&&tabs.filter(t=>t.active),t=a&&a.length===1?a[0]:(await chrome.tabs.query({active:true,currentWindow:true}))[0];
    return t&&p.tab===t.id?p.sample:null;
  }catch(e){return null;}
}
chrome.runtime.onMessage.addListener(function(msg,sender,reply){
  if(!msg||!["kl-fullscreen","kl-live-sample","kl-live-end"].includes(msg.type)||!sender||!sender.tab||!Number.isInteger(sender.tab.id))return;
  (async function(){
    try{
      if(msg.type==="kl-live-end"){
        await queueMemory(async function(){
          var p=await sessionRead("klPlayback");
          if(p&&p.tab===sender.tab.id&&p.frame===(sender.frameId||0))await sessionWrite("klPlayback",null);
        });
        reply({recover:false});return;
      }
      if(msg.type==="kl-fullscreen"){var t=await chrome.tabs.get(sender.tab.id),w=await chrome.windows.get(t.windowId);reply({fullscreen:w.state==="fullscreen"});return;}
      var sample=klCleanSample(msg.sample);if(!sample){reply({recover:false});return;}
      await queueMemory(async function(){
        try{
        var tab=await chrome.tabs.get(sender.tab.id),win=await chrome.windows.get(tab.windowId);
        if(!tab.active||!win.focused){reply({recover:false});return;}
        var s=(await tvLoad()).settings,now=Date.now(),session=await sessionReadMany(["klPlayback","klMonitorRunning"]),prior=session.klPlayback,frame=sender.frameId||0;
        var recording=s.autoMonitor!==false&&session.klMonitorRunning!==false;
        // One active-video record, favour the largest visible video; no URLs or content.
        var selected=!prior||prior.tab!==tab.id||now-prior.at>=KL_FRESH_MS||prior.frame===frame||sample.area>=prior.sample.area;
        if(selected&&recording){
          var previousSample=prior&&prior.tab===tab.id&&prior.frame===frame&&now-prior.at<KL_FRESH_MS?prior.sample:null;
          var previous=previousSample&&previousSample.status;
          var kinds=[];
          if(sample.online===false&&(!previousSample||previousSample.online!==false))kinds.push("offline");
          if(sample.online&&previousSample&&previousSample.online===false)kinds.push("online");
          if(sample.status==="stalled"&&previous!=="stalled")kinds.push("interruption");
          if(sample.status==="frame-watch"&&previous!=="frame-watch")kinds.push("frames");
          if(sample.status==="playing"&&["stalled","frame-watch","buffering"].includes(previous))kinds.push("resumed");
          await klEventsMany(kinds,now,{klPlayback:{tab:tab.id,frame:frame,at:now,sample:sample}});
        }
        var allow=false;
        if(selected&&msg.recover===true&&sample.live&&sample.online&&sample.status==="stalled"&&sample.reason==="buffered-stall"&&sample.buffer>=1.5&&sample.ready>=2&&s.profile==="live"&&s.autoRecovery!==false){
          // Global budget across frames and video changes; recheck tab and focus before action.
          var t=await chrome.tabs.get(tab.id),w=await chrome.windows.get(t.windowId);
          var log=await sessionRead("klRecoveryBudget");log=Array.isArray(log)?log.filter(n=>Number.isFinite(n)&&now-n<600000):[];
          var last=log.length?log[log.length-1]:0;
          if(t.active&&w.focused&&log.length<2&&(!last||now-last>=120000)){
            log.push(now);await sessionWrite("klRecoveryBudget",log);if(recording)await klEvent("recovery",now);allow=true;
          }
        }
        reply({recover:allow});
        // Statistics are not on the recovery decision path; failures must never block playback.
        if(selected&&recording)try{
          var continuous=prior&&prior.tab===tab.id&&prior.frame===frame&&now>=prior.at&&now-prior.at<KL_FRESH_MS;
          // Do not sum frame batches from a newly selected/competing frame.
          await klRecordQuality({...sample,quality:continuous&&sample.quality&&sample.quality.ms<=now-prior.at+10000?sample.quality:null},now);
        }catch(ignored){}
        }catch(e){try{reply({recover:false});}catch(ignored){}}
      });
    }catch(e){try{reply({recover:false,fullscreen:false});}catch(ignored){}}
  })();
  return true;
});
