"use strict";
var LIVE_WARN_MB=100, LIVE_CLEAR_MB=120, LIVE_URGENT_MB=50, MONITOR_MAX=1024;
function liveMemoryState(mb, prev) {
  prev=prev || {low:0, state:"normal"};
  if (!Number.isFinite(mb) || mb<=0) return {low:prev.low,state:"unknown"};
  if (mb<LIVE_URGENT_MB) return {low:2,state:"critical"};
  if (mb<LIVE_WARN_MB) {
    var count=Math.min(2,(prev.low||0)+1);
    return {low:count,state:count>=2?"low":"watch"};
  }
  if(mb<LIVE_CLEAR_MB && (prev.state==="low"||prev.state==="critical"))return {low:2,state:"low"};
  return {low:0,state:"normal"};
}
function liveCandidate(tabs,cfg,now,pressure,newTabId) {
  var d=cfg.discard, limit=Number(cfg.tabLimit)||0;
  var count=tabs.filter(t=>!t.discarded).length;
  var eligible=tabs.filter(t=>Number.isFinite(t.lastAccessed)&&now-t.lastAccessed>60000&&
    t.id!==newTabId&&!t.active&&!t.pinned&&!t.audible&&!t.discarded&&t.autoDiscardable!==false)
    .sort((a,b)=>a.lastAccessed-b.lastAccessed);
  return eligible.find(t=>(d.minutes>0 && now-t.lastAccessed>d.minutes*60000)||
      (limit>0 && count>limit)||(d.onLowMemory && (pressure==="low"||pressure==="critical")));
}
function readLiveMemory(j) {
  j=j||{};
  var n=(v,min)=>Number.isFinite(v)&&v>=min?Math.round(v):null;
  var total=n(j.swapTotalMB,0),free=n(j.swapFreeMB,0);
  return {mb:n(j.availMB,1),totalMB:n(j.totalMB,1),swapTotalMB:total,swapUsedMB:total!==null&&free!==null&&free<=total?total-free:null,cpu:Number.isFinite(j.cpuPercent)&&j.cpuPercent>=0&&j.cpuPercent<=100?Math.round(j.cpuPercent):null,gpu:["off","enabled"].includes(j.gpu)?j.gpu:"unknown"};
}
function liveMonitorSample(mon,mb,now,loaded,pressure,unloads,mem,playback) {
  if(!mon || !mon.running)return mon;
  var s={at:now,mb:Number.isFinite(mb)&&mb>0?Math.round(mb):null,loaded:Math.max(0,loaded),pressure:pressure,unloads:unloads||0,swapUsed:mem?mem.swapUsedMB:null,swapTotal:mem?mem.swapTotalMB:null,cpu:mem?mem.cpu:null,gpu:mem?mem.gpu:"unknown",playback:playback&&playback.status||null,live:!!(playback&&playback.live)};
  var samples=(Array.isArray(mon.samples)?mon.samples:[]).slice(-(MONITOR_MAX-1));samples.push(s);
  return {...mon,running:true,started:mon.started,samples:samples};
}
