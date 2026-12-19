"use strict";
var LIVE_WARN_MB=100, LIVE_CLEAR_MB=120, LIVE_URGENT_MB=50, MONITOR_MAX=289, MONITOR_BUCKET_MS=300000, MONITOR_WINDOW_MS=86400000;
function liveMemoryState(mb, prev) {
  prev=prev || {low:0, state:"normal"};
  if (!Number.isFinite(mb) || mb<=0) return {low:0,state:"unknown"};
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
  var count=tabs.filter(t=>!t.discarded).length;
  var eligible=tabs.filter(t=>Number.isFinite(t.lastAccessed)&&now-t.lastAccessed>60000&&
    t.id!==newTabId&&!t.active&&!t.pinned&&!t.audible&&!t.discarded&&t.autoDiscardable!==false)
    .sort((a,b)=>a.lastAccessed-b.lastAccessed);
  return eligible.filter(t=>(d.minutes>0 && now-t.lastAccessed>d.minutes*60000)||
      (limit>0 && count>limit)||(d.onLowMemory && (pressure==="low"||pressure==="critical")));
}
function liveCandidate(tabs,cfg,now,pressure,newTabId){return liveCandidates(tabs,cfg,now,pressure,newTabId)[0];}
function readLiveMemory(j) {
  j=j||{};
  var n=(v,min)=>Number.isFinite(v)&&v>=min?Math.round(v):null;
  var total=n(j.swapTotalMB,0),free=n(j.swapFreeMB,0),ramTotal=n(j.totalMB,1),available=n(j.availMB,1);
  // Impossible, unverified or missing RAM values are not pressure signals; swap remains independent.
  if(ramTotal===null||available===null||j.availMB>j.totalMB)available=null;
  return {mb:available,totalMB:ramTotal,swapTotalMB:total,swapUsedMB:total!==null&&free!==null&&j.swapFreeMB<=j.swapTotalMB?total-free:null,cpu:Number.isFinite(j.cpuPercent)&&j.cpuPercent>=0&&j.cpuPercent<=100?Math.round(j.cpuPercent):null,gpu:["off","enabled"].includes(j.gpu)?j.gpu:"unknown"};
}
// Keep only five-minute aggregates and the last sample, in session RAM. No per-video URLs or history.
function klMonitorNew(now,auto) {
  return {schema:2,running:true,auto:!!auto,started:now,buckets:[],last:null,first:null};
}
function klMonitorNormalize(mon,now){
  // Old sessions cannot be mixed into the aggregates. Never change the user's start/stop preference.
  if(!mon||mon.schema===2)return mon;
  var n=klMonitorNew(now,mon.auto);
  if(!mon.running){n.running=false;n.ended=now;}
  return n;
}
function klMonitorMode(playback,pressure){
  if(pressure!=="normal"||(playback&&playback.reason&&playback.reason!=="none"))return "watch";
  if(!playback||playback.status==="playing"||playback.status==="paused")return "stable";
  return "watch";
}
function klShouldSample(mon,now,pressure,unloads,playback){
  var last=mon&&mon.last;
  if(!last||now-last.at<0||unloads)return true;
  var mode=klMonitorMode(playback,pressure),status=playback&&playback.status||null,reason=playback&&playback.reason||null;
  if(last.pressure!==pressure||last.playback!==status||last.reason!==reason||last.mode!==mode)return true;
  return now-last.at>=(mode==="stable"?120000:30000);
}
function liveMonitorSample(mon,mb,now,loaded,pressure,unloads,mem,playback) {
  if(!mon||!mon.running)return mon;
  mon=klMonitorNormalize(mon,now);
  var s={at:now,mb:Number.isFinite(mb)&&mb>0?Math.round(mb):null,loaded:Math.max(0,loaded),pressure:pressure,unloads:unloads||0,swapUsed:mem?mem.swapUsedMB:null,swapTotal:mem?mem.swapTotalMB:null,cpu:mem?mem.cpu:null,gpu:mem?mem.gpu:"unknown",playback:playback&&playback.status||null,live:!!(playback&&playback.live),reason:playback&&playback.reason||null,mode:klMonitorMode(playback,pressure)};
  var start=Math.floor(now/MONITOR_BUCKET_MS)*MONITOR_BUCKET_MS,cut=start-MONITOR_WINDOW_MS;
  var buckets=(mon.buckets||[]).filter(b=>b.start>=cut&&b.start<=start).slice(-MONITOR_MAX);
  var i=buckets.findIndex(b=>b.start===start),b=i<0?{start:start,first:now,last:now,n:0,ramN:0,ramSum:0,ramMin:null,ramMax:null,cpuN:0,cpuSum:0,cpuMax:null,swapN:0,swapSum:0,swapMax:null,pressure:0,live:0,playing:0,stalled:0,unloads:0,stable:0,watch:0}:{...buckets[i]};
  b.first=Math.min(b.first,now);b.last=Math.max(b.last,now);b.n++;
  if(Number.isFinite(s.mb)){b.ramN++;b.ramSum+=s.mb;b.ramMin=b.ramMin===null?s.mb:Math.min(b.ramMin,s.mb);b.ramMax=b.ramMax===null?s.mb:Math.max(b.ramMax,s.mb);}
  if(Number.isFinite(s.cpu)){b.cpuN++;b.cpuSum+=s.cpu;b.cpuMax=b.cpuMax===null?s.cpu:Math.max(b.cpuMax,s.cpu);}
  if(Number.isFinite(s.swapUsed)){b.swapN++;b.swapSum+=s.swapUsed;b.swapMax=b.swapMax===null?s.swapUsed:Math.max(b.swapMax,s.swapUsed);}
  if(["low","critical"].includes(pressure))b.pressure++;
  if(s.live&&s.playback){b.live++;if(s.playback==="playing")b.playing++;if(s.playback==="stalled")b.stalled++;}
  b.unloads+=s.unloads;b[s.mode]++;
  if(i<0)buckets.push(b);else buckets[i]=b;
  return {...mon,last:s,first:mon.first||s,buckets:buckets.slice(-MONITOR_MAX)};
}
var KL_EVENT_KINDS=["interruption","frames","resumed","recovery","offline","online"];
function klAddEventBucket(buckets,kind,now){
  if(!KL_EVENT_KINDS.includes(kind))return buckets||[];
  var start=Math.floor(now/MONITOR_BUCKET_MS)*MONITOR_BUCKET_MS,cut=start-MONITOR_WINDOW_MS;
  var a=(buckets||[]).filter(x=>x.start>=cut&&x.start<=start).slice(-MONITOR_MAX),i=a.findIndex(x=>x.start===start);
  var b=i<0?{start:start}:{...a[i]};b[kind]=(b[kind]||0)+1;
  if(i<0)a.push(b);else a[i]=b;
  return a.slice(-MONITOR_MAX);
}
