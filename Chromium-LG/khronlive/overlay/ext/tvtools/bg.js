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
var memorySerial=Promise.resolve(), memoryFallback=Object.create(null), memoryDirty=new Set();
// Volatile counters, explicitly per worker, never written to flash or sent outside the extension.
var klHealthStarted=Date.now(),klHealth={storageReadsFailed:0,storageWritesFailed:0,monitorErrors:0,invalidRam:0,recoveryAllowed:0,recoveryDenied:0,bootDeferred:0,alarmCoalesced:0,recoveryPressureDenied:0};
function klFault(key){klHealth[key]=Math.min(1000000000,klHealth[key]+1);}
function klHealthSnapshot(){return {...klHealth,workerStarted:klHealthStarted,pendingKeys:memoryDirty.size};}
// Keep the most recent RAM value for a failed write even if the next storage read succeeds.
// Dirty keys are cleared only by a successful write of that key; no extra retries or timers.
async function sessionReadResult(keys){
  var out=Object.create(null),ok=false;
  try{
    if(!chrome.storage.session||!chrome.storage.session.get)throw Error("session unavailable");
    var stored=await chrome.storage.session.get(keys);
    if(!stored||typeof stored!=="object")throw Error("invalid session read");
    ok=true;
    for(var k of keys){
      if(!memoryDirty.has(k))memoryFallback[k]=stored[k];
    }
  }catch(e){klFault("storageReadsFailed");}
  for(var k of keys)out[k]=memoryFallback[k];
  return {ok:ok,values:out};
}
async function sessionReadMany(keys){return (await sessionReadResult(keys)).values;}
async function sessionRead(key){return (await sessionReadMany([key]))[key];}
async function sessionWriteMany(values){
  var keys=Object.keys(values);
  if(!keys.length)return true;
  Object.assign(memoryFallback,values);
  for(var k of keys)memoryDirty.add(k);
  try{
    if(!chrome.storage.session||!chrome.storage.session.set)throw Error("session unavailable");
    await chrome.storage.session.set(values);
    for(var k of keys)memoryDirty.delete(k);
    return true;
  }catch(e){klFault("storageWritesFailed");return false;}
}
function sessionWrite(key,value){return sessionWriteMany({[key]:value});}
async function sinceDiscard(){
  var read=await sessionReadResult(["liveLastDiscard"]),last=read.values.liveLastDiscard;
  if(!read.ok)return -1;
  if(last===undefined||last===0)return Infinity;
  return Number.isFinite(last)&&last>=0?Date.now()-last:-1;
}
function deadline(p,ms) {
  return new Promise(resolve=>{
    var id=setTimeout(()=>resolve({ok:false}),ms);
    Promise.resolve(p).then(v=>{clearTimeout(id);resolve({ok:true,value:v})},()=>{clearTimeout(id);resolve({ok:false})});
  });
}
function canDiscard(t) {
  return t&&!t.active&&!t.pinned&&!t.audible&&!t.discarded&&t.autoDiscardable!==false&&
    Number.isFinite(t.lastAccessed)&&Date.now()-t.lastAccessed>60000;
}
// A protected or unverified video candidate can be skipped, but an uncertain reservation stops the cycle.
// Never scan more than three candidates, and never reserve or unload more than one per cycle.
var KL_DISCARD_PROBES=3;
async function tryDiscard(id) {
  try {
    var t=await chrome.tabs.get(id);
    if(!canDiscard(t))return "skip";
    var probe=await deadline(chrome.tabs.sendMessage(id,{type:"khronlive-stats"},{frameId:0}),350);
    // Distinguish an explicit "no video" response from a timeout, missing receiver or malformed answer.
    if(!probe.ok||(probe.value!==null&&(!probe.value||probe.value.paused!==true)))return "skip";
    t=await chrome.tabs.get(id);if(!canDiscard(t))return "skip";
    if(!await sessionWrite("liveLastDiscard",Date.now()))return "stop";
    t=await chrome.tabs.get(id);if(!canDiscard(t))return "stop";
    await chrome.tabs.discard(id);return "done";
  } catch(e){return "stop";}
}
async function safeDiscard(id){return (await tryDiscard(id))==="done";}
async function discardOne(candidates){
  if(!candidates.length||await sinceDiscard()<30000)return false;
  for(var t of candidates.slice(0,KL_DISCARD_PROBES)){
    var result=await tryDiscard(t.id);
    if(result==="done")return true;
    if(result!=="skip")break;
  }
  return false;
}
function queueMemory(fn) {
  memorySerial=memorySerial.catch(()=>{}).then(fn).catch(()=>{});
  return memorySerial;
}
function enforceTabLimit(s,newTabId) {
  if(!(Number(s.tabLimit)>0))return;
  return queueMemory(async function(){
    var tabs=await chrome.tabs.query({});
    await discardOne(liveCandidates(tabs,{discard:{minutes:0,onLowMemory:false},tabLimit:s.tabLimit},Date.now(),"normal",newTabId));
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
    .catch(function () { return readLiveMemory(null); })
    .then(function(mem){if(mem.mb===null)klFault("invalidRam");return mem;});
}

// Read only the small current record. Migrate a hot schema-2 session without resetting its statistics.
async function klLoadMonitor(settings,now,create,initial){
  var original=arguments.length>3?initial:await sessionRead("liveMonitor"),m=klStoreMigrate(original,now),mon=m.state;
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
async function klSaveSample(mon,mb,now,loaded,pressure,unloads,mem,playback,extra){
  var result=klStoreSample(mon,mb,now,loaded,pressure,unloads,mem,playback),values={...extra||{},liveMonitor:result.state};
  if(result.rollover)values.klMonitorArchive=klStoreSeal(await sessionRead("klMonitorArchive"),result.seal,result.state.current.start);
  if(!await sessionWriteMany(values)&&extra)await sessionWriteMany(extra);
  return result.state;
}
function klFreshMonitor(now,auto){
  var mon=klStoreNew(now,auto);
  return {liveMonitor:mon,klMonitorArchive:[],klMonitorRunning:true,klEvents:[],klEventBuckets:[],klQualityHistory:[],klQualityCurrent:null};
}
// Same 30-second protection alarm. Only the small diagnostic record is read each cycle.
// Do not reset the period when a Manifest V3 worker wakes again. Never create a second alarm.
function klEnsureAlarm(){
  var name="tvtools-discard",create=()=>chrome.alarms.create(name,{periodInMinutes:0.5});
  if(!chrome.alarms.get){create();return;}
  chrome.alarms.get(name).then(a=>{if(!a||a.periodInMinutes!==0.5)create();}).catch(()=>{klFault("monitorErrors");create();});
}
klEnsureAlarm();
var klAlarmPending=false, KL_START_GRACE_MS=90000;
chrome.alarms.onAlarm.addListener(function (alarm) {
  if (alarm.name !== "tvtools-discard") return;
  // Skip redundant periodic work when an earlier cycle is waiting on the same serialized queue.
  if(klAlarmPending){klFault("alarmCoalesced");return;}
  klAlarmPending=true;
  return queueMemory(async function(){
    var r=await tvLoad();
    syncScreenSaver(r.settings);
    var d=tvDiscard(r.settings,r.lowMem);
    // Independent small records read together within this serialized cycle only; no long-lived cache.
    var protection=d.minutes>0||d.onLowMemory||Number(r.settings.tabLimit)>0;
    var keys=protection||r.settings.autoMonitor!==false?["liveMonitor","liveMemoryState","klPlayback","klBootStarted"]:["liveMonitor"];
    var read=await sessionReadResult(keys),snapshot=read.values,verified=read.ok,mon=null;
    try{
      mon=await klLoadMonitor(r.settings,Date.now(),true,snapshot.liveMonitor);
      if(mon&&mon.running&&mon.auto&&r.settings.autoMonitor===false){
        mon={...mon,running:false,stoppedBySetting:true,ended:Date.now()};
        await sessionWriteMany({liveMonitor:mon,klMonitorRunning:false,klPlayback:null});
      }
      if(mon&&mon.stoppedBySetting&&r.settings.autoMonitor!==false){
        var reset=klFreshMonitor(Date.now(),true);mon=reset.liveMonitor;await sessionWriteMany(reset);
      }
    }catch(e){klFault("monitorErrors");mon=null;}
    if(!protection&&!(mon&&mon.running))return;
    if(keys.length===1){var more=await sessionReadResult(["liveMemoryState","klPlayback","klBootStarted"]);Object.assign(snapshot,more.values);verified=verified&&more.ok;}
    var res=await Promise.all([chrome.tabs.query({}),tvMemorySample()]);
    var tabs=res[0],mem=res[1],mb=mem.mb,prior=snapshot.liveMemoryState,state=liveMemoryState(mb,verified?prior:null);
    var pressureChanged=!prior||state.state!==prior.state||state.low!==prior.low;
    // Keep independent destructive-action reservation separate and confirmed.
    // The marker is session-only and survives worker suspension, but not a browser restart.
    // Defer only age-based background discards during startup; actual pressure and explicit tab limits remain active.
    var now=Date.now(),boot=snapshot.klBootStarted,bootValid=Number.isFinite(boot)&&boot>=0&&boot<=now;
    var bootGrace=!verified||!bootValid||now-boot<KL_START_GRACE_MS;
    var extra={};if(pressureChanged)extra.liveMemoryState=state;
    if(verified&&!bootValid)extra.klBootStarted=now;
    var policy=bootGrace?{...d,minutes:0}:d;
    var candidates=liveCandidates(tabs,{discard:policy,tabLimit:r.settings.tabLimit},now,state.state,-1);
    if(verified&&bootGrace&&d.minutes>0&&!candidates.length&&tabs.some(t=>canDiscard(t)&&now-t.lastAccessed>d.minutes*60000))klFault("bootDeferred");
    var did=verified&&await discardOne(candidates)?1:0;
    if(mon&&mon.running){
      var playback=await klActivePlayback(tabs,snapshot.klPlayback),now=Date.now();
      try{
        if(klShouldSample(mon,now,state.state,did,playback)){
          await klSaveSample(mon,mb,now,tabs.filter(t=>!t.discarded).length-did,state.state,did,mem,playback,Object.keys(extra).length?extra:null);
          return;
        }
      }catch(e){klFault("monitorErrors");}
    }
    if(Object.keys(extra).length)await sessionWriteMany(extra);
  }).finally(()=>{klAlarmPending=false;});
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
    coverage:klCoverage(combined,end),health:klHealthSnapshot(),qualitySummary:klQualityCombined(values.klQualityHistory,values.klQualityCurrent,end)};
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
    } catch(e) { klFault("monitorErrors");try{reply(null)}catch(ignored){} }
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
async function klEventsMany(kinds,now,extra,pending){
  extra=extra||{};
  if(!kinds.length){if(pending)Object.assign(pending,extra);else if(Object.keys(extra).length)await sessionWriteMany(extra);return;}
  var values=await sessionReadMany(["klEvents","klEventBuckets"]);
  var events=Array.isArray(values.klEvents)?values.klEvents:[],buckets=values.klEventBuckets||[];
  for(var kind of kinds){events=events.slice(-31);events.push({kind:kind,at:now});buckets=klAddEventBucket(buckets,kind,now);}
  var changes={...extra,klEvents:events,klEventBuckets:buckets};
  if(pending)Object.assign(pending,changes);else await sessionWriteMany(changes);
}
async function klEvent(kind,now){return klEventsMany([kind],now);}
async function klRecordQuality(sample,now,pending,initial){
  if(!sample.live||(!sample.quality&&!sample.timing))return;
  var start=Math.floor(now/300000)*300000,current=arguments.length>3?initial:await sessionRead("klQualityCurrent");
  if(current&&current.start!==start){
    // Commit a sealed bucket once every five minutes; only the small current bucket changes per report.
    var a=klQualityHistoryAppend(await sessionRead("klQualityHistory"),current,start);
    var values={klQualityHistory:a,klQualityCurrent:klQualityBucket(start,sample.quality,sample.timing,null)};
    if(pending)Object.assign(pending,values);else await sessionWriteMany(values);
    return;
  }
  var value=klQualityBucket(start,sample.quality,sample.timing,current);
  if(pending)pending.klQualityCurrent=value;else await sessionWrite("klQualityCurrent",value);
}
// Same-tab frame requests arriving together share one lookup; discard immediately after settlement.
var klFullscreenPending=new Map();
function klFullscreenState(tabId){
  if(klFullscreenPending.has(tabId))return klFullscreenPending.get(tabId);
  var p=Promise.resolve().then(async()=>{
    var t=await chrome.tabs.get(tabId),w=await chrome.windows.get(t.windowId);
    return {fullscreen:w.state==="fullscreen"};
  }).finally(()=>{if(klFullscreenPending.get(tabId)===p)klFullscreenPending.delete(tabId);});
  klFullscreenPending.set(tabId,p);return p;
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
// Recovery requires confirmed session read AND a persisted reservation before authorization.
// A failed write is a conservative reservation in this worker, but never authorizes recovery.
async function klAuthorizeRecovery(tabId){
  var read=await sessionReadResult(["klRecoveryBudget","liveMemoryState"]);
  if(!read.ok)return false;
  // Keep the existing retry budget. Under known low/critical RAM, defer optional media seeks/play requests.
  // A full swap alone is never permission to act; the native memory guard remains unchanged.
  var pressure=read.values.liveMemoryState;
  if(pressure&&["low","critical"].includes(pressure.state)){klFault("recoveryPressureDenied");return false;}
  var now=Date.now(),log=read.values.klRecoveryBudget;
  if(log===undefined)log=[];
  if(!Array.isArray(log)||log.some(n=>!Number.isFinite(n)||n<0||n>now))return false;
  log=log.filter(n=>now-n<600000).sort((a,b)=>a-b);
  if(log.length>=2||(log.length&&now-log[log.length-1]<120000))return false;
  var tab=await chrome.tabs.get(tabId),win=await chrome.windows.get(tab.windowId);
  if(!tab.active||!win.focused)return false;
  if(!await sessionWrite("klRecoveryBudget",[...log,now]))return false;
  // The tab may have changed during the asynchronous reservation.
  tab=await chrome.tabs.get(tabId);win=await chrome.windows.get(tab.windowId);
  return !!(tab.active&&win.focused);
}
chrome.runtime.onMessage.addListener(function(msg,sender,reply){
  if(!msg||!["kl-fullscreen","kl-live-sample","kl-live-end"].includes(msg.type)||!sender||!sender.tab||!Number.isInteger(sender.tab.id))return;
  var replied=false;
  function decision(allow){
    if(replied)return;
    replied=true;
    if(msg.type==="kl-live-sample"&&msg.recover===true)klFault(allow?"recoveryAllowed":"recoveryDenied");
    reply({recover:allow});
  }
  (async function(){
    try{
      if(msg.type==="kl-live-end"){
        await queueMemory(async function(){
          var p=await sessionRead("klPlayback");
          if(p&&p.tab===sender.tab.id&&p.frame===(sender.frameId||0))await sessionWrite("klPlayback",null);
        });
        decision(false);return;
      }
      if(msg.type==="kl-fullscreen"){reply(await klFullscreenState(sender.tab.id));return;}
      var sample=klCleanSample(msg.sample);if(!sample){decision(false);return;}
      await queueMemory(async function(){
        try{
          var tab=await chrome.tabs.get(sender.tab.id),win=await chrome.windows.get(tab.windowId);
          if(!tab.active||!win.focused){decision(false);return;}
          var s=(await tvLoad()).settings,now=Date.now(),frame=sender.frameId||0;
          var candidate=msg.recover===true&&sample.live&&sample.online&&sample.status==="stalled"&&sample.reason==="buffered-stall"&&sample.buffer>=1.5&&sample.ready>=2&&s.profile==="live"&&s.autoRecovery!==false;
          // With the monitor and recovery off, avoid all session storage operations for routine reports.
          if(s.autoMonitor===false&&!candidate){decision(false);return;}
          var qualityRead=s.autoMonitor!==false&&sample.live&&(sample.quality||sample.timing);
          var read=await sessionReadResult(qualityRead?["klPlayback","klMonitorRunning","klQualityCurrent"]:["klPlayback","klMonitorRunning"]),session=read.values,prior=session.klPlayback;
          var recording=s.autoMonitor!==false&&session.klMonitorRunning!==false;
          var selected=!prior||prior.tab!==tab.id||now-prior.at>=KL_FRESH_MS||prior.frame===frame||sample.area>=prior.sample.area;
          var allow=!!(selected&&candidate&&read.ok&&await klAuthorizeRecovery(tab.id));
          // Reply before any event/quality writes. The serial queue still guarantees order for the next report.
          decision(allow);
          if(selected&&recording){
            var playbackWrites={},qualityWrites={};
            try{
              var previousSample=prior&&prior.tab===tab.id&&prior.frame===frame&&now>=prior.at&&now-prior.at<KL_FRESH_MS?prior.sample:null;
              var previous=previousSample&&previousSample.status,kinds=[];
              if(sample.online===false&&(!previousSample||previousSample.online!==false))kinds.push("offline");
              if(sample.online&&previousSample&&previousSample.online===false)kinds.push("online");
              if(sample.status==="stalled"&&previous!=="stalled")kinds.push("interruption");
              if(sample.status==="frame-watch"&&previous!=="frame-watch")kinds.push("frames");
              if(sample.status==="playing"&&["stalled","frame-watch","buffering"].includes(previous))kinds.push("resumed");
              if(allow)kinds.push("recovery");
              await klEventsMany(kinds,now,{klPlayback:{tab:tab.id,frame:frame,at:now,sample:sample}},playbackWrites);
            }catch(e){klFault("monitorErrors");}
            try{
              var continuous=prior&&prior.tab===tab.id&&prior.frame===frame&&now>=prior.at&&now-prior.at<KL_FRESH_MS;
              await klRecordQuality({...sample,quality:continuous&&sample.quality&&sample.quality.ms<=now-prior.at+10000?sample.quality:null},now,qualityWrites,session.klQualityCurrent);
            }catch(e){klFault("monitorErrors");}
            // One ordinary diagnostic write. On a combined failure, attempt the playback/event record alone once
            // so that a quality quota failure cannot prevent its persistence. No timers or recovery actions.
            var together={...playbackWrites,...qualityWrites};
            if(!await sessionWriteMany(together)&&Object.keys(playbackWrites).length&&Object.keys(qualityWrites).length)
              await sessionWriteMany(playbackWrites);
          }
        }catch(e){klFault("monitorErrors");decision(false);}
      });
    }catch(e){if(msg.type==="kl-fullscreen")reply({fullscreen:false});else decision(false);}
  })();
  return true;
});
