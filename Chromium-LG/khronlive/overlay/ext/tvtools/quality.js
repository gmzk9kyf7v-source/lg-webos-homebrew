"use strict";
// Observational only. No extra timers, probes, player controls, or identifiers in the reports.
function klQualityNew(){return {prev:null,roll:[],batch:null};}
function klQualityValid(s,p,now){
  return s&&p&&p.live===true&&p.status==="playing"&&s.visible===true&&!s.paused&&!s.seeking&&!s.ended&&!s.error&&!s.recent&&
    Number.isFinite(now)&&Number.isFinite(s.position)&&Number.isSafeInteger(s.frames)&&Number.isSafeInteger(s.dropped)&&s.frames>=0&&s.dropped>=0&&s.dropped<=s.frames&&s.width>0&&s.height>0;
}
function klQualitySum(list){
  return list.reduce((t,x)=>({total:t.total+x.total,dropped:t.dropped+x.dropped,ms:t.ms+x.ms,n:t.n+x.n}),{total:0,dropped:0,ms:0,n:0});
}
function klQualityLevel(roll){
  if(roll.length<6)return "unknown";
  var last=klQualitySum(roll.slice(-6));
  if(last.dropped/last.total<.02)return "normal";
  if(roll.length<18)return "drops";
  var middle=klQualitySum(roll.slice(-12,-6)),first=klQualitySum(roll.slice(-18,-12));
  if(middle.dropped/middle.total>=.02&&last.dropped/last.total-first.dropped/first.total>=.01&&middle.dropped/middle.total-first.dropped/first.total>=.01)return "degraded";
  return "drops";
}
function klQualityStep(q,s,p,now){
  q=q||klQualityNew();
  if(!klQualityValid(s,p,now))return {prev:null,roll:[],batch:q.batch};
  var prev=q.prev,next={prev:{id:s.id,at:now,position:s.position,frames:s.frames,dropped:s.dropped,width:s.width,height:s.height},roll:q.roll,batch:q.batch};
  if(!prev)return next;
  var ms=now-prev.at,total=s.frames-prev.frames,dropped=s.dropped-prev.dropped,position=s.position-prev.position;
  // Counter resets, source/size changes, seeks or a delayed timer are not valid quality intervals.
  if(prev.id!==s.id||prev.width!==s.width||prev.height!==s.height||ms<5000||ms>22000||position<.2||position>ms/1000*2+2||!Number.isSafeInteger(total)||total<=0||total>ms*.24||!Number.isSafeInteger(dropped)||dropped<0||dropped>total){
    next.roll=[];return next;
  }
  var part={total:total,dropped:dropped,ms:ms,n:1};
  next.roll=q.roll.slice(-17).concat([part]);
  next.batch=q.batch?klQualitySum([q.batch,part]):part;
  // Report only a bounded batch. Lost/late reports are missing observations, never extrapolated.
  if(next.batch.ms>120000||next.batch.n>24)next.batch=part;
  return next;
}
function klQualityTake(q){
  if(!q||!q.batch)return null;
  var b={...q.batch,level:klQualityLevel(q.roll)};q.batch=null;return b;
}
function klQualityClean(v){
  if(!v||!Number.isSafeInteger(v.total)||v.total<=0||v.total>28800||!Number.isSafeInteger(v.dropped)||v.dropped<0||v.dropped>v.total||
    !Number.isSafeInteger(v.ms)||v.ms<5000||v.ms>120000||v.total>v.ms*.24||!Number.isSafeInteger(v.n)||v.n<1||v.n>24||v.ms<v.n*5000||v.ms>v.n*22000)return null;
  return {total:v.total,dropped:v.dropped,ms:v.ms,n:v.n,level:["unknown","normal","drops","degraded"].includes(v.level)?v.level:"unknown"};
}
function klTimingClean(t){
  if(!t||!["startup","source-change"].includes(t.kind)||!Number.isSafeInteger(t.ms)||t.ms<0||t.ms>120000)return null;
  return {kind:t.kind,ms:t.ms};
}
function klTimingObserved(mark,previous,current,now){
  if(!mark||!Number.isFinite(mark.at)||!current||!Number.isFinite(now)||now<mark.at||now-mark.at>120000)return null;
  return {kind:previous&&previous!==current?"source-change":"startup",ms:Math.round(now-mark.at)};
}
// Compact current 5-minute aggregate; the worker seals a bucket only when the interval changes.
function klQualityBucket(start,q,t,old){
  var b=old&&old.start===start?{...old}:{start:start,total:0,dropped:0,ms:0,n:0,degraded:0,drops:0,starts:0,startMs:0,startMax:0,changes:0,changeMs:0,changeMax:0};
  if(q){b.total+=q.total;b.dropped+=q.dropped;b.ms+=q.ms;b.n+=q.n;if(q.level==="degraded")b.degraded++;else if(q.level==="drops")b.drops++;}
  if(t){var isChange=t.kind==="source-change";if(isChange){b.changes++;b.changeMs+=t.ms;b.changeMax=Math.max(b.changeMax,t.ms);}else{b.starts++;b.startMs+=t.ms;b.startMax=Math.max(b.startMax,t.ms);}}
  return b;
}
function klQualityHistoryAppend(history,current,start){
  var cut=start-86400000,a=(history||[]).filter(b=>b.start>=cut&&b.start<start);
  if(current&&current.start>=cut&&current.start<start){
    a=a.filter(b=>b.start!==current.start);a.push(current);
  }
  return a.sort((x,y)=>x.start-y.start).slice(-288);
}
function klQualitySummary(buckets,end){
  var cut=Math.floor(end/300000)*300000-86400000;
  var a=(buckets||[]).filter(b=>b.start>=cut&&b.start<=end);
  var sum=k=>a.reduce((n,b)=>n+(b[k]||0),0),max=k=>a.reduce((n,b)=>Math.max(n,b[k]||0),0);
  var total=sum("total"),dropped=sum("dropped"),ms=sum("ms"),n=sum("n"),starts=sum("starts"),changes=sum("changes");
  return {total:total,dropped:dropped,observedMs:ms,intervals:n,dropPercent:total?Math.round(dropped/total*10000)/100:null,
    fps:ms?Math.round((total-dropped)*1000/ms*10)/10:null,degradedReports:sum("degraded"),dropReports:sum("drops"),
    starts:starts,startMeanMs:starts?Math.round(sum("startMs")/starts):null,startMaxMs:starts?max("startMax"):null,
    changes:changes,changeMeanMs:changes?Math.round(sum("changeMs")/changes):null,changeMaxMs:changes?max("changeMax"):null};
}
