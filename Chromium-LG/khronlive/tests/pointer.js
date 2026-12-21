const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
let now=100000,timers=new Map(),seq=0,events={},classes=new Set(),full=true,recorded=[],simulateProgress=false,rectReads=0,qualityReads=0,bufferReads=0,seekReads=0,observerFn=null;
const v={tagName:"VIDEO",isConnected:true,paused:false,ended:false,error:null,seeking:false,currentSrc:"blob:test",src:"",currentTime:10,duration:Infinity,readyState:4,videoWidth:1280,videoHeight:720,get buffered(){bufferReads++;return {length:1,start:()=>0,end:()=>1000}},get seekable(){seekReads++;return {length:1,start:()=>0,end:()=>1000}},getVideoPlaybackQuality(){qualityReads++;return {totalVideoFrames:Math.round(this.currentTime*30),droppedVideoFrames:0}},getBoundingClientRect(){rectReads++;return {left:0,top:0,right:1920,bottom:1080,width:1920,height:1080}}};
const doc={visibilityState:"visible",fullscreenElement:null,documentElement:{classList:{toggle(n,on){if(on)classes.add(n);else classes.delete(n)}}},querySelectorAll:()=>[v],addEventListener(n,f){(events[n]??=[]).push(f)}};
const win={innerWidth:1920,innerHeight:1000,addEventListener(n,f){(events[n]??=[]).push(f)}};win.top=win;
const ctx=vm.createContext({document:doc,window:win,screen:{width:1920,height:1080},navigator:{onLine:true},getComputedStyle:()=>({visibility:"visible"}),chrome:{runtime:{sendMessage:async(msg)=>{recorded.push({msg,at:now});return {fullscreen:full}}}},IntersectionObserver:class{constructor(f){this.f=f;observerFn=f}observe(){this.f([{isIntersecting:true,intersectionRatio:1}])}disconnect(){}},Date:class extends Date{static now(){return now}},setTimeout(f,d){timers.set(++seq,{f,at:now+d});return seq},clearTimeout(i){timers.delete(i)}});
for(const n of ["live-policy.js","live-view.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools",n),"utf8"),ctx);
function event(n,target=v){for(const f of events[n]||[])f({type:n,target,isTrusted:true})}
async function advance(n){let end=now+n;for(;;){let x=[...timers].sort((a,b)=>a[1].at-b[1].at).find(([,e])=>e.at<=end);if(!x)break;timers.delete(x[0]);if(simulateProgress&&!v.paused)v.currentTime+=(x[1].at-now)/1000;now=x[1].at;x[1].f();await Promise.resolve();await Promise.resolve()}if(simulateProgress&&!v.paused)v.currentTime+=(end-now)/1000;now=end}
(async()=>{
  ctx.KLView.configure({immersive:true,pageDark:false,autoRecovery:false,autoMonitor:false,autoHidePointer:true});await Promise.resolve();await Promise.resolve();
  await advance(3999);assert(!classes.has("kl-pointer-hidden-040"));await advance(1);assert(classes.has("kl-pointer-hidden-040"));
  event("pointermove");assert(!classes.has("kl-pointer-hidden-040"));await advance(4000);assert(classes.has("kl-pointer-hidden-040"));
  v.paused=true;event("pause");assert(!classes.has("kl-pointer-hidden-040"));await advance(5000);assert(!classes.has("kl-pointer-hidden-040"));
  v.paused=false;event("playing");await advance(4000);assert(classes.has("kl-pointer-hidden-040"));
  full=false;event("resize");await advance(150);assert(!classes.has("kl-pointer-hidden-040"));
  // Stable playback observes locally, zero periodic worker messages.
  v.paused=true;event("pause");v.paused=false;
  simulateProgress=true;recorded=[];
  ctx.KLView.configure({immersive:true,pageDark:false,autoRecovery:true,autoHidePointer:true});event("playing");
  await advance(30000);
  const samples=()=>recorded.filter(x=>x.msg.type==="kl-live-sample");
  assert.equal(samples().length,0);
  rectReads=qualityReads=bufferReads=seekReads=0;await advance(30000);assert.equal(qualityReads,3);assert.equal(rectReads,3);assert.equal(bufferReads,0);assert.equal(seekReads,3);assert.equal(samples().length,0);
  // Clipped frames have no statistics reads; no recovery while hidden.
  observerFn([{isIntersecting:false,intersectionRatio:0}]);qualityReads=0;await advance(60000);assert.equal(qualityReads,0);assert.equal(samples().length,0);
  observerFn([{isIntersecting:true,intersectionRatio:1}]);await advance(40000);
  // Local stall detector still runs at the same cadence and requests only when buffered.
  simulateProgress=false;await advance(60000);
  assert.equal(samples().length,1);assert.equal(samples()[0].msg.recover,true);
  assert.equal(samples()[0].msg.sample.reason,"buffered-stall");assert(!JSON.stringify(samples()[0]).includes("blob:test"));
  await advance(30000);assert.equal(samples().length,1);
  // Offline stall never requests a recovery.
  v.paused=true;event("pause");v.paused=false;event("play");simulateProgress=true;await advance(40000);
  ctx.navigator.onLine=false;simulateProgress=false;await advance(60000);assert.equal(samples().length,1);
  ctx.navigator.onLine=true;
  // Pointer-only mode reads no video quality/frames.
  v.paused=true;event("pause");v.paused=false;ctx.KLView.configure({immersive:true,autoRecovery:false,autoHidePointer:true});event("play");
  qualityReads=0;await advance(60000);assert.equal(qualityReads,0);
  v.paused=true;event("pause");assert(!classes.has("kl-pointer-hidden-040"));
  v.paused=false;event("play");await advance(4000);v.error={code:4};event("error");
  assert(!classes.has("kl-pointer-hidden-040"));await advance(10000);assert(!classes.has("kl-pointer-hidden-040"));
  console.log("PASS: pointer hide/restore, one geometry per visible tick, zero stable buffer reads/IPC, buffered recovery, offline and invisible protection");
})().catch(err=>{console.error(err);process.exit(1)});
