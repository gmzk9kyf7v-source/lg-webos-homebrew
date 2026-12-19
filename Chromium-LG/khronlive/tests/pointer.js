const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
let now=100000,timers=new Map(),seq=0,events={},classes=new Set(),full=true;
const v={tagName:"VIDEO",isConnected:true,paused:false,ended:false,error:null,seeking:false,currentSrc:"blob:test",src:"",currentTime:10,duration:Infinity,readyState:4,videoWidth:1280,videoHeight:720,buffered:{length:1,start:()=>0,end:()=>1000},seekable:{length:1,start:()=>0,end:()=>1000},getVideoPlaybackQuality(){return {totalVideoFrames:300,droppedVideoFrames:0}},getBoundingClientRect(){return {left:0,top:0,right:1920,bottom:1080,width:1920,height:1080}}};
const doc={visibilityState:"visible",fullscreenElement:null,documentElement:{classList:{toggle(n,on){if(on)classes.add(n);else classes.delete(n)}}},querySelectorAll:()=>[v],addEventListener(n,f){(events[n]??=[]).push(f)}};
const win={innerWidth:1920,innerHeight:1000,addEventListener(n,f){(events[n]??=[]).push(f)}};win.top=win;
const ctx=vm.createContext({document:doc,window:win,screen:{width:1920,height:1080},navigator:{onLine:true},getComputedStyle:()=>({visibility:"visible"}),chrome:{runtime:{sendMessage:async()=>({fullscreen:full})}},IntersectionObserver:class{constructor(f){this.f=f}observe(){this.f([{isIntersecting:true,intersectionRatio:1}])}disconnect(){}},Date:class extends Date{static now(){return now}},setTimeout(f,d){timers.set(++seq,{f,at:now+d});return seq},clearTimeout(i){timers.delete(i)}});
for(const n of ["live-policy.js","live-view.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools",n),"utf8"),ctx);
function event(n,target=v){for(const f of events[n]||[])f({type:n,target,isTrusted:true})}
async function advance(n){let end=now+n;for(;;){let x=[...timers].sort((a,b)=>a[1].at-b[1].at).find(([,e])=>e.at<=end);if(!x)break;timers.delete(x[0]);now=x[1].at;x[1].f();await Promise.resolve();await Promise.resolve()}now=end}
(async()=>{
  ctx.KLView.configure({immersive:true,pageDark:false,autoRecovery:false,autoMonitor:false,autoHidePointer:true});await Promise.resolve();await Promise.resolve();
  await advance(3999);assert(!classes.has("kl-pointer-hidden-040"));await advance(1);assert(classes.has("kl-pointer-hidden-040"));
  event("pointermove");assert(!classes.has("kl-pointer-hidden-040"));await advance(4000);assert(classes.has("kl-pointer-hidden-040"));
  v.paused=true;event("pause");assert(!classes.has("kl-pointer-hidden-040"));await advance(5000);assert(!classes.has("kl-pointer-hidden-040"));
  v.paused=false;event("playing");await advance(4000);assert(classes.has("kl-pointer-hidden-040"));
  full=false;event("resize");await advance(150);assert(!classes.has("kl-pointer-hidden-040"));
  console.log("PASS fullscreen pointer hide, immediate restore, pause and exit");
})().catch(err=>{console.error(err);process.exit(1)});
