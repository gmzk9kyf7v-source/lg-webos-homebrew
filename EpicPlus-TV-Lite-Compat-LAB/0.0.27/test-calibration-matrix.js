'use strict';
const assert=require('assert'),factory=require('./packed/service/buffer-script');
function fixture(storage={},version='1.5.20'){
 let now=0,id=0,timers=new Map(),target=null,writes=0,events={};
 const d={hidden:false,addEventListener(n,f){(events[n]||(events[n]=[])).push(f);}};
 const w={document:d,navigator:{onLine:true},performance:{now:()=>now},localStorage:{getItem:k=>storage[k]||null,setItem(k,v){storage[k]=v;writes++;}},setTimeout(fn,ms){timers.set(++id,{fn,at:now+ms});return id;},clearTimeout(i){timers.delete(i);},addEventListener:d.addEventListener,__epicTV004:{bufferTarget:()=>target}};
 class Hls {constructor(k,config={}){this.config=Object.assign({backBufferLength:Infinity,liveBackBufferLength:null,maxBufferLength:30,maxMaxBufferLength:600},config);this.currentLevel=0;this.levels=[{bitrate:3000000,details:{live:k==='live',targetduration:6}}];}attachMedia(v){this.media=v;return 7;}}
 Hls.version=version;w.Hls=Hls;const original=Hls.prototype.attachMedia,api=factory(w,true,h=>h.constructor.version==="1.5.20");
 function emit(n,v){(events[n]||[]).forEach(f=>f({type:n,target:v||d}));}
 function start(k,config={},reuse){let v=reuse||{tagName:'VIDEO',paused:false,ended:false,seeking:false,error:null,isConnected:true,currentSrc:'blob:test',currentTime:300,playbackRate:1,readyState:4,duration:k==='live'?Infinity:200000,behind:250,ahead:30,frames:500,get buffered(){return {length:1,start:()=>Math.max(0,this.currentTime-this.behind),end:()=>this.currentTime+this.ahead}},getVideoPlaybackQuality(){return {totalVideoFrames:this.frames,droppedVideoFrames:0}}};let h=new Hls(k,config);assert.equal(h.attachMedia(v),7);target={video:v,kind:k};emit('playing',v);return {v,h};}
 function advance(seconds,v,evict){for(let i=0;i<seconds;i+=10){if(v&&!v.paused&&!v.seeking){v.currentTime+=10;v.frames+=250;v.behind+=10;if(evict&&Number.isFinite(evict.config.backBufferLength))v.behind=Math.min(v.behind,evict.config.backBufferLength+6);}now+=10000;for(const [key,t] of Array.from(timers)){if(t.at<=now){timers.delete(key);t.fn();}}assert(timers.size<=1,'one bounded timer with diagnostics closed');}}
 return {w,d,api,emit,start,advance,storage,original,timers,setTarget:x=>target=x,writes:()=>writes};
}

const caps={live:{floor:90,behind:180,mib:192},film:{floor:240,behind:600,mib:384},series:{floor:180,behind:480,mib:320}};
const table=[];
for(let kind of Object.keys(caps))for(let mbps of [2,4,6,8,12,20,35]){
  let f=fixture(),{v,h}=f.start(kind);v.currentTime=0;v.behind=0;h.levels[0].bitrate=mbps*1000000;
  f.advance(60,v,h);assert.equal(h.config.backBufferLength,Infinity);f.advance(10,v,h);
  assert.equal(h.config.maxBufferLength,30);assert(h.config.backBufferLength>=caps[kind].floor&&h.config.backBufferLength<=caps[kind].behind);
  const first=h.config.backBufferLength;
  f.advance(6*3600,v,h);const snap=f.api.snapshot();assert.equal(h.config.maxBufferLength,30);assert.equal(h.currentLevel,0);assert.equal(snap.rollbacks,0);assert.equal(snap.interruptions,0);assert(snap.samples.length<=60);assert(h.config.backBufferLength<=first);assert(h.config.backBufferLength>=caps[kind].floor);assert(v.behind<=h.config.backBufferLength+6);assert(f.writes()<=3);assert.equal(snap.current.limited,snap.current.projection>caps[kind].mib);if(!snap.current.limited)assert(snap.current.mib<=caps[kind].mib);
  table.push({kind,mbps,first,final:h.config.backBufferLength,behind:Math.round(snap.current.behind),ahead:snap.current.ahead,estimatedMiB:snap.current.mib,projectedMiB:snap.current.projection,unavoidable:snap.current.limited,targetMiB:caps[kind].mib,overBudget:snap.current.mib>caps[kind].mib,retainedSamples:snap.samples.length});
  f.api.mode('off');assert.equal(h.config.backBufferLength,Infinity);assert.equal(f.timers.size,0);
}
console.log('MATRIX',JSON.stringify(table,null,2));
console.log('PASS 21 independent 6h virtual pressure runs using packaged JS');
for(let kind of Object.keys(caps)){
 let f=fixture(),{v,h}=f.start(kind);assert(f.api.update(kind,'behind',caps[kind].floor));assert(f.api.update(kind,'period',20));assert(f.api.update(kind,'mib',128));assert(!f.api.update(kind,'behind',caps[kind].floor-1));assert(!f.api.update(kind,'future',29));assert(!f.api.update(kind,'mib',127));assert(!f.api.update(kind,'period',19));assert(!f.api.update(kind,'future',91));
 f.advance(70,v,h);assert.equal(h.config.backBufferLength,caps[kind].floor);v.ahead=2;v.readyState=2;f.advance(10,v);assert.equal(h.config.backBufferLength,Infinity);assert(f.api.snapshot().settings.fallback[kind]);assert.equal(f.api.snapshot().rollbacks,1);
 v.ahead=30;v.readyState=4;f.advance(100,v);assert.equal(h.config.backBufferLength,Infinity);
 let restarted=fixture(f.storage),r=restarted.start(kind);restarted.advance(60,r.v,r.h);assert.equal(r.h.config.backBufferLength,Infinity);restarted.advance(10,r.v,r.h);assert.equal(r.h.config.backBufferLength,caps[kind].behind);assert.equal(restarted.api.snapshot().settings.profiles[kind].behind,caps[kind].floor);
 restarted.api.recover(kind,true);restarted.advance(70,r.v,r.h);assert.equal(r.h.config.backBufferLength,caps[kind].behind);assert.equal(restarted.api.snapshot().settings.fallback[kind],false);
 console.log('PASS',kind,'minimum and maximum validation; starvation rollback; persisted failed calibration; fresh-session stable profile; factory restore');
}
let f=fixture(),{v,h}=f.start('live');f.advance(70,v,h);assert.equal(h.config.backBufferLength,180);v.ahead=24;h.levels[0].bitrate=35000000;f.advance(60,v,h);assert.equal(h.config.backBufferLength,180);h.levels[0].bitrate=2000000;f.advance(120,v,h);assert.equal(h.config.backBufferLength,180);assert.equal(h.config.maxBufferLength,30);v.seeking=true;f.emit('seeking',v);assert.equal(h.config.backBufferLength,Infinity);assert.equal(f.timers.size,0);v.seeking=false;f.emit('seeked',v);v.behind=0;f.advance(70,v,h);assert(h.config.backBufferLength>=90&&Number.isFinite(h.config.backBufferLength));assert(h.config.maxBufferLength===30);console.log('PASS high-bitrate transition retains prior cap instead of massive purge; seek suspension and safe rearm');
let a=fixture(),r=a.start('live');a.advance(70,r.v,r.h);assert.equal(r.h.config.backBufferLength,180);r.v.ahead=0;r.v.readyState=2;a.emit('waiting',r.v);assert.equal(r.h.config.backBufferLength,Infinity);a.emit('error',r.v);assert.equal(a.timers.size,0);r.v.error=null;r.v.ahead=30;r.v.readyState=4;r.v.currentSrc='blob:new';let next=a.start('live',{},r.v);a.advance(70,next.v,next.h);assert.equal(next.h.config.backBufferLength,180);assert.equal(a.api.snapshot().rollbacks,1);console.log('PASS terminal error, cleanup and new HLS instance safely recalibrates');
