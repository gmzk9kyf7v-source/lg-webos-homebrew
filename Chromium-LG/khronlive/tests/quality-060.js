const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const ctx=vm.createContext({Date});
for(const n of ["quality.js","memory.js","summary.js","report.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools",n),"utf8"),ctx);
const p={live:true,status:"playing"};let q=ctx.klQualityNew(),now=100000,frames=0,dropped=0,position=0;
function tick(mod={},policy=p,loss=0,ms=10000){
  now+=ms;position+=ms/1000;frames+=Math.round(ms*.05);dropped+=loss;
  q=ctx.klQualityStep(q,{id:1,position,frames,dropped,width:1920,height:1080,visible:true,paused:false,seeking:false,ended:false,error:false,recent:false,...mod},policy,now);
}
tick();for(let i=0;i<6;i++)tick();
let packet=ctx.klQualityTake(q);assert.equal(packet.total,3000);assert.equal(packet.ms,60000);assert.equal(packet.level,"normal");assert.equal(ctx.klQualityTake(q),null);
for(let i=0;i<6;i++)tick({},p,15);
assert.equal(ctx.klQualityTake(q).level,"drops");
for(let i=0;i<6;i++)tick({},p,15);
packet=ctx.klQualityTake(q);assert.equal(packet.level,"degraded");assert(ctx.klQualityClean(packet));
tick({seeking:true});assert.equal(q.prev,null);assert.equal(q.roll.length,0);
tick();tick({frames:0,dropped:0});assert.equal(q.roll.length,0);
tick({},p);tick({width:1280});assert.equal(q.roll.length,0);
tick({id:2});assert.equal(q.roll.length,0);
tick({},p,0,30000);assert.equal(q.roll.length,0);
tick({}, {...p,live:false});assert.equal(q.prev,null);
tick({frames:null});assert.equal(q.prev,null);
tick({paused:true});assert.equal(q.prev,null);
for(const invalid of [{...packet,ms:0},{...packet,dropped:packet.total+1},{...packet,total:1e10},{...packet,n:0},{...packet,ms:1.5},{...packet,total:NaN}])assert.equal(ctx.klQualityClean(invalid),null);
assert.equal(ctx.klTimingObserved(null,"a","b",1000),null);
assert.equal(ctx.klTimingObserved({at:0},"a","b",120001),null);
assert.equal(ctx.klTimingObserved({at:10},"a","b",9),null);
assert.equal(ctx.klTimingObserved({at:100},"a","b",2000).kind,"source-change");
assert.equal(ctx.klTimingObserved({at:100},null,"b",2000).kind,"startup");
assert.equal(ctx.klTimingObserved({at:100},"b","b",2000).kind,"startup");
assert.equal(ctx.klTimingClean({kind:"startup",ms:300}).ms,300);
assert.equal(ctx.klTimingClean({kind:"channel-name",ms:300}),null);
let history=[],current=null;
const quality={total:3000,dropped:30,ms:60000,n:6,level:"normal"};
for(let t=0;t<=48*3600000;t+=60000){
 let start=Math.floor(t/300000)*300000;
 if(current&&start!==current.start){history=ctx.klQualityHistoryAppend(history,current,start);current=null;}
 current=ctx.klQualityBucket(start,quality,t%600000===0?{kind:"source-change",ms:2000}:null,current);
}
assert.equal(history.length,288);assert.equal(current.total,3000);
let s=ctx.klQualitySummary([...history,current],48*3600000);
assert.equal(s.total,1441*3000);assert.equal(s.dropped,1441*30);assert.equal(s.dropPercent,1);assert.equal(s.fps,49.5);assert.equal(s.changes,145);assert.equal(s.changeMeanMs,2000);
let report=ctx.klBuildReport({running:true,started:0,buckets:[],eventBuckets:[],qualitySummary:{...s,url:"https://private.example/token",id:"PRIVATE_ID"},playback:{width:1920,height:1080,live:true,online:true,status:"playing",url:"https://secret.example",customUA:"PRIVATE_UA"},last:{mb:500,cpu:20,pressure:"normal",cookie:"PRIVATE_COOKIE"},settings:{password:"PRIVATE_PASSWORD"},events:[{name:"PRIVATE_EVENT"}]},48*3600000);
const r=JSON.parse(report);assert.equal(r.appVersion,"0.9.0");assert.equal(r.quality.fps,49.5);assert.equal(r.latestPlayback.width,1920);
assert(!report.includes("PRIVATE_"));assert(!report.includes("https://"));assert(!report.includes("cookie"));assert(!report.includes("password"));
let focused=0,button={disabled:false,focus(){focused++}},body={},other={},doc={activeElement:body,body};
ctx.klRestoreFocus(doc,button,true);assert.equal(focused,1);
doc.activeElement=other;ctx.klRestoreFocus(doc,button,true);assert.equal(focused,1);
doc.activeElement=body;ctx.klRestoreFocus(doc,button,false);assert.equal(focused,1);
button.disabled=true;ctx.klRestoreFocus(doc,button,true);assert.equal(focused,1);
assert.match(ctx.klQualityText(s),/Cambios de fuente observados/);
assert.match(ctx.klQualityText(null),/Sin datos/);
console.log("PASS: quality deltas, sustained degradation, source/counter/visibility/reset protection, bounded 48h simulation, export allowlist, focus preservation.");
