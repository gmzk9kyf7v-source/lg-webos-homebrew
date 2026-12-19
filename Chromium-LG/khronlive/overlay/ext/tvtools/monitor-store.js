"use strict";
// Split the monitor into a small current record and sealed five-minute buckets in session RAM.
// The proven sample/pressure logic in memory.js remains unchanged.
function klStoreNew(now,auto){
  return {schema:3,running:true,auto:!!auto,started:now,coverageSince:now,current:null,last:null,first:null};
}
function klStoreMigrate(mon,now){
  if(!mon||mon.schema===3)return {state:mon,archive:null,changed:false};
  if(mon.schema===2){
    var a=(mon.buckets||[]).filter(b=>b&&Number.isFinite(b.start)).sort((a,b)=>a.start-b.start).slice(-MONITOR_MAX);
    var current=a.pop()||null;
    var state={...mon,schema:3,current:current,coverageSince:now};delete state.buckets;
    return {state:state,archive:a,changed:true};
  }
  var state=klStoreNew(now,mon.auto);
  if(!mon.running){state.running=false;state.ended=now;}
  return {state:state,archive:[],changed:true};
}
function klStoreSeal(archive,old,start){
  var cut=start-MONITOR_WINDOW_MS;
  var a=(Array.isArray(archive)?archive:[]).filter(b=>b&&b.start>=cut&&b.start<start);
  if(old&&old.start>=cut&&old.start<start){a=a.filter(b=>b.start!==old.start);a.push(old);}
  return a.sort((x,y)=>x.start-y.start).slice(-(MONITOR_MAX-1));
}
function klStoreSample(mon,mb,now,loaded,pressure,unloads,mem,playback){
  if(!mon||!mon.running)return {state:mon,rollover:false,seal:null};
  var start=Math.floor(now/MONITOR_BUCKET_MS)*MONITOR_BUCKET_MS,old=mon.current;
  var rollover=!!old&&old.start!==start;
  // Reuse the exact sampler with only the active bucket. Old sealed data never passes through this path.
  var temp={...mon,schema:2,buckets:!rollover&&old?[old]:[]};
  var result=liveMonitorSample(temp,mb,now,loaded,pressure,unloads,mem,playback);
  var b={...result.buckets[result.buckets.length-1]};
  var gap=mon.last&&Number.isFinite(mon.last.at)?now-mon.last.at:0;
  // A missed sampling interval is not a video interruption. Stable cadence 120 s + 60 s tolerance.
  if(gap>180000){
    b.gapN=(b.gapN||0)+1;
    b.gapSpanMs=(b.gapSpanMs||0)+gap;
    b.gapMaxMs=Math.max(b.gapMaxMs||0,gap);
  }
  if(gap<0)b.clockBack=(b.clockBack||0)+1;
  return {state:{...mon,last:result.last,first:result.first,current:b},rollover:rollover,seal:rollover?old:null};
}
function klStoreCombined(state,archive,end){
  var start=Math.floor(end/MONITOR_BUCKET_MS)*MONITOR_BUCKET_MS,cut=start-MONITOR_WINDOW_MS;
  var a=(Array.isArray(archive)?archive:[]).filter(b=>b&&b.start>=cut&&b.start<=start);
  if(state&&state.current&&state.current.start>=cut&&state.current.start<=start){
    a=a.filter(b=>b.start!==state.current.start);a.push(state.current);
  }
  return {...state||{},buckets:a.sort((x,y)=>x.start-y.start).slice(-MONITOR_MAX)};
}
function klCoverage(mon,end){
  var cut=Math.floor(end/MONITOR_BUCKET_MS)*MONITOR_BUCKET_MS-MONITOR_WINDOW_MS;
  var a=((mon&&mon.buckets)||[]).filter(b=>b.start>=cut&&b.start<=end&&b.last<=end);
  var n=0,span=0,max=0,clockBack=0;
  for(var b of a){n+=b.gapN||0;span+=b.gapSpanMs||0;max=Math.max(max,b.gapMaxMs||0);clockBack+=b.clockBack||0;}
  var age=mon&&mon.last&&Number.isFinite(mon.last.at)&&end>=mon.last.at?end-mon.last.at:null;
  var lower=mon&&Number.isFinite(mon.started)?Math.max(cut,mon.started):cut;
  var partial=!!(mon&&Number.isFinite(mon.coverageSince)&&mon.coverageSince>lower);
  return {gapCount:n,gapSpanMs:span,gapMaxMs:max,lastSampleAgeMs:age,clockBack:clockBack,partial:partial};
}
function klQualityCombined(history,current,end){
  var list=Array.isArray(history)?history.slice():[];
  if(current){list=list.filter(b=>b.start!==current.start);list.push(current);}
  return klQualitySummary(list,end);
}
