"use strict";
var LIVE_WARN_MB=100, LIVE_CLEAR_MB=120, LIVE_URGENT_MB=50;
function liveMemoryState(mb, prev) {
  prev=prev || {low:0, state:"normal"};
  if (!Number.isFinite(mb) || mb<0) return {low:0,state:"unknown"};
  if (mb<LIVE_URGENT_MB) return {low:2,state:"critical"};
  if (mb<LIVE_WARN_MB) {
    var count=Math.min(2,(prev.low||0)+1);
    return {low:count,state:count>=2?"low":"watch"};
  }
  if(mb<LIVE_CLEAR_MB && (prev.state==="low"||prev.state==="critical"))return {low:2,state:"low"};
  return {low:0,state:"normal"};
}
function liveCandidates(tabs,cfg,now,pressure,newTabId) {
  var d=cfg.discard, limit=Number(cfg.tabLimit)||0;
  var count=0;if(limit>0)for(var t of tabs)if(!t.discarded)count++;
  var overLimit=limit>0&&count>limit,low=d.onLowMemory&&(pressure==="low"||pressure==="critical");
  if(!overLimit&&!low&&!(d.minutes>0))return [];
  return tabs.filter(t=>Number.isFinite(t.lastAccessed)&&now-t.lastAccessed>60000&&
    t.id!==newTabId&&!t.active&&!t.pinned&&!t.audible&&!t.discarded&&t.autoDiscardable!==false&&
    (overLimit||low||(d.minutes>0&&now-t.lastAccessed>d.minutes*60000)))
    .sort((a,b)=>a.lastAccessed-b.lastAccessed);
}
function liveCandidate(tabs,cfg,now,pressure,newTabId){return liveCandidates(tabs,cfg,now,pressure,newTabId)[0];}
function readLiveMemory(j) {
  j=j||{};
  var age=Date.now()-j.sampledAt;
  if(!Number.isFinite(j.sampledAt)||j.sampledAt<=0||!Number.isFinite(age)||age<0||age>20000)j={};
  var n=(v,min)=>Number.isFinite(v)&&v>=min?Math.round(v):null;
  var total=n(j.swapTotalMB,0),free=n(j.swapFreeMB,0),ramTotal=n(j.totalMB,1),available=n(j.availMB,0);
  // Impossible, unverified or missing RAM values are not pressure signals; swap remains independent.
  if(ramTotal===null||available===null||j.availMB>j.totalMB)available=null;
  return {mb:available,totalMB:ramTotal,swapTotalMB:total,swapUsedMB:total!==null&&free!==null&&j.swapFreeMB<=j.swapTotalMB?total-free:null,cpu:Number.isFinite(j.cpuPercent)&&j.cpuPercent>=0&&j.cpuPercent<=100?Math.round(j.cpuPercent):null,gpu:["off","enabled"].includes(j.gpu)?j.gpu:"unknown"};
}
