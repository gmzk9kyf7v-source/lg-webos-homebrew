// TV Tools background worker: hardware-video flag from the launcher, the user agent rule, tab unloading, the tab
// limit and the screen saver setting.
"use strict";
importScripts("settings.js", "memory.js", "backup.js");

// run.sh writes hw.json next to this file: {"hardware": true} when the TV's hardware decoder is in use, plus
// "h264": true when it decodes only H.264 (webOS 4, NDL API 1), and "lowmem" / "freeMB": whether the TV had less than
// 200 MB free when the browser started (Lite mode "Auto" is then on) and how much.
async function klStoreHardwareFlags(values) {
  // On mature profiles the worker can restart frequently. Avoid redundant persistent writes.
  var changed=values;
  try {
    var old=await chrome.storage.local.get(Object.keys(values));
    changed=Object.fromEntries(Object.entries(values).filter(([key,value])=>old[key]!==value));
  }catch(e){} // if the read failed, keep the previous full-write fallback
  if(Object.keys(changed).length)await chrome.storage.local.set(changed);
}
fetch(chrome.runtime.getURL("hw.json"))
  .then(function (r) { return r.json(); })
  .then(function (j) {
    return klStoreHardwareFlags({ hardware: j.hardware !== false, hwH264: j.h264 === true, lowMem: j.lowmem === true,
                                  freeMB: typeof j.freeMB === "number" ? j.freeMB : null });
  })
  .catch(function () { return klStoreHardwareFlags({ hardware: true, hwH264: false, lowMem: false, freeMB: null }); })
  .catch(function(e){console.warn("TV Tools: hardware flags",e);});

// USER AGENT for network requests (page.js covers navigator.userAgent). One dynamic rule: the TV or custom user
// agent on every request, except to and from the sites set to "desktop version". Client hints that would still say
// "Chromium on Linux" are removed so sites see one consistent browser.
var UA_RULE = 1, GOOGLE_RULE = 2;
var ALL_TYPES = ["main_frame", "sub_frame", "stylesheet", "script", "image", "font", "object", "xmlhttprequest",
  "ping", "csp_report", "media", "websocket", "webtransport", "webbundle", "other"];

var appliedUA=null;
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
  var signature=JSON.stringify(rules);
  if(signature===appliedUA)return Promise.resolve();
  return chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds:[UA_RULE,GOOGLE_RULE],addRules:rules}).then(()=>{appliedUA=signature;});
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
  var now=Date.now();
  if(!Number.isFinite(last)||last<0)return -1;
  if(last>now){
    // A backwards clock correction must not leave the old cooldown blocked for hours.
    // Re-reserve a complete cooldown; never authorize an immediate discard.
    return await sessionWrite("liveLastDiscard",now)?0:-1;
  }
  return now-last;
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
// At most three candidates plus one final selected-candidate probe; one reservation/discard per cycle.
var KL_DISCARD_PROBES=3;
async function tryDiscard(id,stillWanted=()=>true) {
  try {
    var t=await chrome.tabs.get(id);
    if(!stillWanted()||!canDiscard(t))return "skip";
    var probe=await deadline(chrome.tabs.sendMessage(id,{type:"khronlive-discard-probe"},{frameId:0}),350);
    // Distinguish an explicit "no video" response from a timeout, missing receiver or malformed answer.
    if(!probe.ok||(probe.value!==null&&(!probe.value||probe.value.paused!==true)))return "skip";
    var url=t.url;
    t=await chrome.tabs.get(id);if(!stillWanted()||!canDiscard(t)||t.url!==url)return "skip";
    if(!await sessionWrite("liveLastDiscard",Date.now()))return "stop";
    t=await chrome.tabs.get(id);if(!stillWanted()||!canDiscard(t)||t.url!==url)return "stop";
    probe=await deadline(chrome.tabs.sendMessage(id,{type:"khronlive-discard-probe"},{frameId:0}),350);
    if(!probe.ok||(probe.value!==null&&(!probe.value||probe.value.paused!==true)))return "stop";
    t=await chrome.tabs.get(id);if(!stillWanted()||!canDiscard(t)||t.url!==url)return "stop";
    await chrome.tabs.discard(id);return "done";
  } catch(e){return "stop";}
}
async function safeDiscard(id){return (await tryDiscard(id))==="done";}
async function discardOne(candidates,stillWanted=()=>true){
  if(!candidates.length||!stillWanted()||await sinceDiscard()<30000)return false;
  for(var t of candidates.slice(0,KL_DISCARD_PROBES)){
    var result=await tryDiscard(t.id,stillWanted);
    if(result==="done")return true;
    if(result!=="skip")break;
  }
  return false;
}
function queueMemory(fn) {
  memorySerial=memorySerial.catch(()=>{}).then(fn).catch(()=>{});
  return memorySerial;
}
var klTabLimitPending=null,klTabLimitTask=null,klTabLimitSeq=0;
function scheduleTabLimit(){
  if(klTabLimitTask||!klTabLimitPending)return klTabLimitTask;
  klTabLimitTask=queueMemory(async function(){
    var request=klTabLimitPending;klTabLimitPending=null;
    if(!request)return;
    var tabs=await chrome.tabs.query({});
    // Prefer a newer policy/request if it arrived while the snapshot was loading.
    if(request.seq!==klTabLimitSeq)return;
    await discardOne(liveCandidates(tabs,{discard:{minutes:0,onLowMemory:false},tabLimit:request.limit},Date.now(),"normal",request.newTabId),()=>request.seq===klTabLimitSeq);
  }).finally(()=>{
    klTabLimitTask=null;
    if(klTabLimitPending)scheduleTabLimit();
  });
  return klTabLimitTask;
}
function enforceTabLimit(s,newTabId) {
  // At most one queued/running check and one latest desired policy; yield to other memory work.
  klTabLimitPending={limit:Number(s.tabLimit)||0,newTabId:newTabId,seq:++klTabLimitSeq};
  if(!klTabLimitPending.limit)klTabLimitPending=null;
  return scheduleTabLimit();
}

// All preferences changes (popup, options, imports and compatibility) share one worker queue.
var settingsSerial=Promise.resolve();
function queueSettings(fn){
  var task=settingsSerial.then(fn);settingsSerial=task.catch(()=>{});return task;
}
function uaChanged(a,b){return ["uaMode","customUA","desktopSites","googleDesktop"].some(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));}
async function commitSettings(old,next){
  if(JSON.stringify(old)===JSON.stringify(next))return old;
  var ua=uaChanged(old,next);
  if(ua)await applyUserAgent(next);
  try{await tvSave(next);}catch(e){
    if(ua)try{await applyUserAgent(old);}catch(rollback){console.warn("TV Tools: UA rollback",rollback);}
    throw e;
  }
  return next;
}
function syncUserAgent(){return queueSettings(async()=>applyUserAgent((await tvLoad()).settings)).catch(e=>console.warn("TV Tools: user agent rule",e));}
chrome.runtime.onMessage.addListener(function(msg,sender,reply){
  if(!msg||msg.type!=="kl-settings-change")return;
  if(!sender||sender.id!==chrome.runtime.id||sender.tab||![chrome.runtime.getURL("popup.html"),chrome.runtime.getURL("options.html")].includes(sender.url)){
    reply({ok:false});return;
  }
  queueSettings(async()=>{
    var old=(await tvLoad()).settings,next=tvApplyChange(old,msg.change);
    return commitSettings(old,next);
  }).then(settings=>reply({ok:true,settings}),()=>reply({ok:false}));
  return true;
});
// Existing compatibility behavior, serialized with user preferences.
chrome.runtime.onMessage.addListener(function(msg,sender,reply){
  if(!msg||msg.cfChallenge!==true||!sender||!sender.tab||sender.frameId!==0||!sender.url)return;
  var url;
  try{url=new URL(sender.url);if(!["http:","https:"].includes(url.protocol))return;}catch(e){return;}
  queueSettings(async()=>{
    var r=await tvLoad(),s=r.settings,host=url.hostname;
    var tab=await chrome.tabs.get(sender.tab.id);
    if(!tab||tab.url!==sender.url||!tvEffective(s,r.hardware,host,r.hwH264).ua)return;
    await commitSettings(s,tvApplyChange(s,{kind:"site",key:"desktopSites",host,add:true}));
    tab=await chrome.tabs.get(sender.tab.id);
    if(tab&&tab.url===sender.url)await chrome.tabs.reload(tab.id);
  }).then(()=>{if(reply)reply({ok:true});},e=>{console.warn("TV Tools: Cloudflare challenge",e);if(reply)reply({ok:false});});
  return true;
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
var unfocusedSince=0,syncChain=null,pendingScreen=null,recheck=0;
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
function syncScreenSaver(s){
  // The screen saver is desired state, not an action history. If a native
  // check is slow, keep only the latest requested mode; never overlap calls.
  pendingScreen=s.screenSaver==="off"?"off":"auto";
  if(!syncChain){
    syncChain=Promise.resolve().then(async()=>{
      while(pendingScreen!==null){
        var mode=pendingScreen;pendingScreen=null;
        if(mode!=="off")await syncKeepScreen(false);
        else await browserInFront().then(syncKeepScreen);
      }
    }).catch(e=>console.warn("TV Tools: screen saver check",e)).finally(()=>{
      syncChain=null;
      if(pendingScreen!==null)syncScreenSaver({screenSaver:pendingScreen});
    });
  }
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

syncUserAgent();
tvLoad().then(function(r){syncScreenSaver(r.settings);}).catch(()=>{});
chrome.runtime.onStartup.addListener(function () {
  tvLoad().then(function (r) { syncScreenSaver(r.settings); });
});
chrome.windows.onFocusChanged.addListener(function () {
  tvLoad().then(function (r) { syncScreenSaver(r.settings); });
});
chrome.storage.onChanged.addListener(function (c, area) {
  if (area !== "local" || !c.settings) return;
  var s=tvNormalizeSettings(c.settings.newValue),old=tvNormalizeSettings(c.settings.oldValue);
  if(uaChanged(s,old))syncUserAgent();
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
async function tvMemorySample(){
  var controller=typeof AbortController==="function"?new AbortController():null;
  var result=await deadline(Promise.resolve().then(()=>fetch(chrome.runtime.getURL("mem.json"),{
    cache:"no-store",...(controller?{signal:controller.signal}:{})
  })).then(r=>r.json()).then(readLiveMemory),1500);
  if(!result.ok&&controller)controller.abort();
  var mem=result.ok?result.value:readLiveMemory(null);
  if(mem.mb===null)klFault("invalidRam");
  return mem;
}

// Keep only the existing 30-second memory protection alarm, not a statistics recorder.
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
    var protection=d.minutes>0||d.onLowMemory||Number(r.settings.tabLimit)>0;
    var recovery=r.settings.autoRecovery!==false&&r.settings.profile==="live";
    if(!protection&&!recovery)return;
    var read=await sessionReadResult(["liveMemoryState","klBootStarted"]),snapshot=read.values,verified=read.ok;
    var res=await Promise.all([protection?chrome.tabs.query({}):Promise.resolve([]),tvMemorySample()]);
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
    if(verified&&protection)await discardOne(candidates);
    if(Object.keys(extra).length)await sessionWriteMany(extra);
  }).finally(()=>{klAlarmPending=false;});
});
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
  if(!Array.isArray(log)||log.some(n=>!Number.isFinite(n)||n<0))return false;
  if(log.some(n=>n>now)){
    // Preserve the number of used reservations, restarting the full safe window.
    await sessionWrite("klRecoveryBudget",Array(Math.min(2,log.length)).fill(now));
    return false;
  }
  log=log.filter(n=>now-n<600000).sort((a,b)=>a-b);
  if(log.length>=2||(log.length&&now-log[log.length-1]<120000))return false;
  var tab=await chrome.tabs.get(tabId),win=await chrome.windows.get(tab.windowId);
  if(!tab.active||!win.focused)return false;
  var mem=await tvMemorySample(),fresh=liveMemoryState(mem.mb,pressure);
  if(["unknown","low","critical"].includes(fresh.state)){klFault("recoveryPressureDenied");return false;}
  if(!await sessionWrite("klRecoveryBudget",[...log,now]))return false;
  // The tab may have changed during the asynchronous reservation.
  tab=await chrome.tabs.get(tabId);win=await chrome.windows.get(tab.windowId);
  return !!(tab.active&&win.focused);
}
// Recovery messages only, no periodic video statistics or per-frame history.
chrome.runtime.onMessage.addListener(function(msg,sender,reply){
  if(!msg||!["kl-fullscreen","kl-live-sample","kl-live-end"].includes(msg.type)||!sender||!sender.tab||!Number.isInteger(sender.tab.id))return;
  if(msg.type==="kl-fullscreen"){
    klFullscreenState(sender.tab.id).then(reply,()=>reply({fullscreen:false}));return true;
  }
  var sample=msg.sample;
  if(msg.type!=="kl-live-sample"||msg.recover!==true||!sample||sample.status!=="stalled"||sample.live!==true||sample.online!==true||sample.reason!=="buffered-stall"||
     !Number.isFinite(sample.buffer)||sample.buffer<1.5||sample.buffer>86400||!Number.isFinite(sample.ready)||sample.ready<2||sample.ready>4){
    reply({recover:false});return;
  }
  queueMemory(async function(){
    var allow=false;
    try{
      var s=(await tvLoad()).settings;
      if(s.profile==="live"&&s.autoRecovery!==false)allow=!!(await klAuthorizeRecovery(sender.tab.id));
    }catch(e){klFault("monitorErrors");}
    klFault(allow?"recoveryAllowed":"recoveryDenied");reply({recover:allow});
  });
  return true;
});
