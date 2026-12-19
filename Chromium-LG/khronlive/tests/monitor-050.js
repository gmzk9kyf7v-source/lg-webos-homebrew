const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const ctx=vm.createContext({});
for(const n of ["memory.js","summary.js","live-policy.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools",n),"utf8"),ctx);
const now=24*3600000,playing={status:"playing",live:true,reason:"none"},waiting={status:"buffering",live:true,reason:"buffer-starved"};
let m=ctx.klMonitorNew(now,true);const mem={swapUsedMB:100,swapTotalMB:600,cpu:17,gpu:"enabled"};
assert(ctx.klShouldSample(m,now,"normal",0,playing));
m=ctx.liveMonitorSample(m,500,now,1,"normal",0,mem,playing);
assert(!ctx.klShouldSample(m,now+30000,"normal",0,playing));
assert(!ctx.klShouldSample(m,now+119999,"normal",0,playing));
assert(ctx.klShouldSample(m,now+120000,"normal",0,playing));
assert(ctx.klShouldSample(m,now+30000,"watch",0,playing));
assert(ctx.klShouldSample(m,now+30000,"normal",0,waiting));
assert(ctx.klShouldSample(m,now+30000,"normal",1,playing));
assert(ctx.klShouldSample(m,now+30000,"normal",0,{...playing,reason:"offline"}));
m=ctx.liveMonitorSample(m,450,now+30000,1,"normal",0,mem,waiting);
assert(!ctx.klShouldSample(m,now+59999,"normal",0,waiting));assert(ctx.klShouldSample(m,now+60000,"normal",0,waiting));
assert(ctx.klShouldSample(m,now+31000,"normal",0,playing));
assert.equal(ctx.klMonitorMode({...playing,reason:"offline"},"normal"),"watch");
assert.equal(ctx.klMonitorNormalize({running:false,auto:true,samples:[1]},now).running,false);
assert.equal(ctx.klSummary(null,[],now).ramMin,null);
let stable=ctx.klMonitorNew(0,true),events=[],samples=0;
for(let t=0;t<=48*3600000;t+=30000){
  if(ctx.klShouldSample(stable,t,"normal",0,playing)){stable=ctx.liveMonitorSample(stable,500,t,1,"normal",0,mem,playing);samples++;}
  if(t%600000===0)events=ctx.klAddEventBucket(events,"recovery",t);
}
const end=48*3600000,s=ctx.klSummary(stable,events,end);
assert.equal(stable.buckets.length,289);assert.equal(s.span,1440);assert.equal(s.samples,721);assert.equal(s.playing,721);assert.equal(s.cpuMean,17);assert.equal(s.ramMin,500);assert.equal(s.recoveries,145);
assert.equal(samples,1441);assert(events.length<=289);
assert(JSON.stringify(stable).length<100000);assert(!JSON.stringify(stable).includes("url"));
let trend=ctx.klMonitorNew(0,true);
for(let t=0;t<3600000;t+=120000){let high=t<1800000;trend=ctx.liveMonitorSample(trend,high?600:450,t,1,"normal",0,{...mem,swapUsedMB:high?100:160},playing);}
let tr=ctx.klMemoryTrend(trend,3600000);assert.equal(tr.state,"watch");assert.equal(tr.ramDrop,150);assert.equal(tr.swapRise,60);
assert.equal(ctx.klMemoryTrend(stable,end).state,"normal");
assert.equal(ctx.klMemoryTrend({...trend,buckets:trend.buckets.slice(-2)},3600000).state,"unknown");
assert.equal(ctx.klMemoryTrend({...trend,buckets:trend.buckets.filter((_,i)=>i!==10)},3600000).state,"unknown");
let p=null,req=0,offlineReq=0,starveReq=0;
for(let i=0;i<34;i++){
  const offline=i>=5&&i<14,starve=i>=14&&i<20;
  const ss={id:1,position:i<5?i*10:40,frames:i<5?i*300:1200,infinite:true,start:0,visible:true,paused:false,seeking:false,ended:false,error:false,recent:false,buffer:starve?0:3,ready:starve?1:3,seekRoom:20,online:!offline};
  p=ctx.klAdvance(p,ss,100000+i*10000,true);
  if(p.request){req++;if(offline)offlineReq++;if(starve)starveReq++;assert(i>=21);}
  if(i===14)assert.equal(ctx.klObservation(ss,p.status),"buffer-starved");
}
assert.equal(offlineReq,0);assert.equal(starveReq,0);assert.equal(req,2);
assert.equal(ctx.klObservation({online:false},"playing"),"offline");
assert.equal(ctx.klObservation({online:true,error:true},"waiting"),"media-error");
assert.equal(ctx.klObservation({online:true},"frame-watch"),"frames");
assert.equal(ctx.klObservation({online:true,ready:3,buffer:3},"stalled"),"buffered-stall");
console.log("PASS: 48h simulated, 24h bounded rolling buckets, adaptive interval, immediate state changes, RAM/swap trend, counted events, offline and buffer recovery guard.");
