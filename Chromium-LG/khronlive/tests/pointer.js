const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
let now=100000,timers=new Map(),seq=0,events={},classes=new Set(),full=true,recorded=[],simulateProgress=false,rectReads=0,qualityReads=0,observerFn=null;
const v={tagName:"VIDEO",isConnected:true,paused:false,ended:false,error:null,seeking:false,currentSrc:"blob:test",src:"",currentTime:10,duration:Infinity,readyState:4,videoWidth:1280,videoHeight:720,buffered:{length:1,start:()=>0,end:()=>1000},seekable:{length:1,start:()=>0,end:()=>1000},getVideoPlaybackQuality(){qualityReads++;return {totalVideoFrames:Math.round(this.currentTime*30),droppedVideoFrames:0}},getBoundingClientRect(){rectReads++;return {left:0,top:0,right:1920,bottom:1080,width:1920,height:1080}}};
const doc={visibilityState:"visible",fullscreenElement:null,documentElement:{classList:{toggle(n,on){if(on)classes.add(n);else classes.delete(n)}}},querySelectorAll:()=>[v],addEventListener(n,f){(events[n]??=[]).push(f)}};
const win={innerWidth:1920,innerHeight:1000,addEventListener(n,f){(events[n]??=[]).push(f)}};win.top=win;
const ctx=vm.createContext({document:doc,window:win,screen:{width:1920,height:1080},navigator:{onLine:true},getComputedStyle:()=>({visibility:"visible"}),chrome:{runtime:{sendMessage:async(msg)=>{recorded.push({msg,at:now});return {fullscreen:full}}}},IntersectionObserver:class{constructor(f){this.f=f;observerFn=f}observe(){this.f([{isIntersecting:true,intersectionRatio:1}])}disconnect(){}},Date:class extends Date{static now(){return now}},setTimeout(f,d){timers.set(++seq,{f,at:now+d});return seq},clearTimeout(i){timers.delete(i)}});
for(const n of ["live-policy.js","quality.js","live-view.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools",n),"utf8"),ctx);
function event(n,target=v){for(const f of events[n]||[])f({type:n,target,isTrusted:true})}
async function advance(n){let end=now+n;for(;;){let x=[...timers].sort((a,b)=>a[1].at-b[1].at).find(([,e])=>e.at<=end);if(!x)break;timers.delete(x[0]);if(simulateProgress&&!v.paused)v.currentTime+=(x[1].at-now)/1000;now=x[1].at;x[1].f();await Promise.resolve();await Promise.resolve()}if(simulateProgress&&!v.paused)v.currentTime+=(end-now)/1000;now=end}
(async()=>{
  ctx.KLView.configure({immersive:true,pageDark:false,autoRecovery:false,autoMonitor:false,autoHidePointer:true});await Promise.resolve();await Promise.resolve();
  await advance(3999);assert(!classes.has("kl-pointer-hidden-040"));await advance(1);assert(classes.has("kl-pointer-hidden-040"));
  event("pointermove");assert(!classes.has("kl-pointer-hidden-040"));await advance(4000);assert(classes.has("kl-pointer-hidden-040"));
  v.paused=true;event("pause");assert(!classes.has("kl-pointer-hidden-040"));await advance(5000);assert(!classes.has("kl-pointer-hidden-040"));
  v.paused=false;event("playing");await advance(4000);assert(classes.has("kl-pointer-hidden-040"));
  full=false;event("resize");await advance(150);assert(!classes.has("kl-pointer-hidden-040"));
  // A fresh confirmed live playback reports state changes, then at 60 s, but checks every 10 s.
  v.paused=true;event("pause");v.paused=false;
  simulateProgress=true;recorded=[];
  ctx.KLView.configure({immersive:true,pageDark:false,autoRecovery:true,autoMonitor:true,autoHidePointer:true});event("playing");
  await advance(20000);
  const samples=()=>recorded.filter(x=>x.msg.type==="kl-live-sample");
  assert.equal(samples().at(-1).msg.sample.status,"playing");
  const count=samples().length;
  await advance(59000);assert.equal(samples().length,count);
  await advance(1000);assert.equal(samples().length,count+1);assert(samples().at(-1).msg.sample.quality.total>0);assert.equal(samples().at(-1).msg.sample.quality.dropped,0);
  ctx.navigator.onLine=false;await advance(10000);assert.equal(samples().at(-1).msg.sample.reason,"offline");
  ctx.navigator.onLine=true;await advance(10000);assert.equal(samples().at(-1).msg.sample.reason,"none");
  v.currentSrc="blob:next";v.currentTime=0;simulateProgress=false;event("loadstart");await advance(2000);simulateProgress=true;event("playing");
  await advance(30000);
  const timings=samples().filter(x=>x.msg.sample.timing);
  assert.equal(timings.length,1);assert.equal(timings[0].msg.sample.timing.kind,"source-change");assert.equal(timings[0].msg.sample.timing.ms,2000);
  assert(!JSON.stringify(timings[0]).includes("blob:next"));
  // Same visible candidate: one geometry read and one video quality read per tick.
  rectReads=qualityReads=0;await advance(30000);
  assert.equal(qualityReads,3);assert.equal(rectReads,3);
  // Clipped frame is not polled for buffer or frames; no recovery or reporting.
  const before=samples().length;observerFn([{isIntersecting:false,intersectionRatio:0}]);
  qualityReads=0;await advance(60000);assert.equal(qualityReads,0);assert.equal(samples().length,before);
  observerFn([{isIntersecting:true,intersectionRatio:1}]);await advance(30000);
  assert(samples().length>before);assert.equal(samples().at(-1).msg.sample.status,"playing");
  v.paused=true;event("pause");assert.equal(recorded.at(-1).msg.type,"kl-live-end");
  console.log("PASS fullscreen pointer hide, immediate restore, pause and exit; adaptive playback reports and immediate network transition");
})().catch(err=>{console.error(err);process.exit(1)});
