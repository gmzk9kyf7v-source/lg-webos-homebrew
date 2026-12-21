"use strict";
// LAB adaptive maintenance is opt-in. The 30 s RAM alarm, pressure state,
// screen saver, recovery and discard gates stay in the original worker.
var klMaintenanceMode="classic",klMaintenanceCache=null,klMaintenanceGeneration=0;
function klInvalidateMaintenance(){
  klMaintenanceGeneration++;klMaintenanceCache=null;
}
var klMaintenanceEvents=["onCreated","onRemoved","onUpdated","onActivated","onReplaced","onMoved","onAttached","onDetached"];
var klMaintenanceEventsReady=false;
function klRegisterMaintenanceEvents(){
  try{
    if(!klMaintenanceEvents.every(n=>chrome.tabs[n]&&typeof chrome.tabs[n].addListener==="function"))return false;
    klMaintenanceEvents.forEach(n=>chrome.tabs[n].addListener(klInvalidateMaintenance));
    chrome.storage.onChanged.addListener((changes,area)=>{
      if(area==="local"&&(changes.settings||changes.lowMem||changes.hardware||changes.hwH264))klInvalidateMaintenance();
    });
    return true;
  }catch(e){return false;}
}
function klSetMaintenanceMode(value){
  klInvalidateMaintenance();
  if(value==="adaptive"&&!klMaintenanceEventsReady)klMaintenanceEventsReady=klRegisterMaintenanceEvents();
  klMaintenanceMode=value==="adaptive"&&klMaintenanceEventsReady?"adaptive":"classic";
}
function klMaintenanceKey(d,limit){
  return JSON.stringify([d.minutes,d.onLowMemory,Number(limit)||0]);
}
function klMaintenanceHealthy(verified,bootGrace,state,prior,mb){
  return klMaintenanceMode==="adaptive"&&verified&&!bootGrace&&state.state==="normal"&&
    prior&&prior.state==="normal"&&Number.isFinite(mb)&&mb>=140;
}
// At most one skipped cycle and only with a recent full snapshot and no due
// action. A normal-pressure sample is still required on every alarm. A delayed
// alarm, clock correction, changed settings or tab event forces a full query.
function klSkipTabs(healthy,key,now){
  var c=klMaintenanceCache;
  if(!healthy||!c||c.key!==key||c.used||!Number.isFinite(now)||now<c.at||
     now-c.at>45000||now>=c.due)return false;
  c.used=true;return true;
}
function klRememberTabs(healthy,key,now,tabs,d,limit,generation,candidates){
  klMaintenanceCache=null;
  if(!healthy||generation!==klMaintenanceGeneration||!Array.isArray(tabs)||candidates.length||
     !Number.isFinite(now)||!Number.isFinite(d.minutes)||d.minutes<0)return;
  var count=tabs.filter(t=>!t.discarded).length;
  if(limit>0&&count>limit)return;
  var due=Infinity;
  for(var t of tabs){
    if(!Number.isInteger(t.id)||!Number.isFinite(t.lastAccessed)||t.lastAccessed>now)return;
    if(t.active||t.pinned||t.audible||t.discarded||t.autoDiscardable===false)continue;
    if(d.minutes>0)due=Math.min(due,t.lastAccessed+Math.max(60000,d.minutes*60000)+1);
  }
  if(due<=now)return;
  klMaintenanceCache={key,at:now,due,used:false};
}
// Read-only APIs can fail or hang. No late result mutates worker state. Do
// Native mutations instead use klMutation: caller deadline with a retained
// gate until actual settlement, plus a session journal for tab discards.
async function klReadOnly(read,ms=1500){
  var r=await deadline(Promise.resolve().then(read),ms);
  if(!r.ok)throw Error("LAB read unavailable");
  return r.value;
}
