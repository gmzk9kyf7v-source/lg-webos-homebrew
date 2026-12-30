'use strict';
const assert=require('assert');let factory=require('./packed/service/buffer-script');
function fixture(storage={},version='1.5.20'){
 let now=0,id=0,timers=new Map(),target=null,writes=0,events={};
 const d={hidden:false,addEventListener(n,f){(events[n]||(events[n]=[])).push(f);}};
 const w={document:d,navigator:{onLine:true},performance:{now:()=>now},localStorage:{getItem:k=>storage[k]||null,setItem(k,v){storage[k]=v;writes++;}},setTimeout(fn,ms){timers.set(++id,{fn,at:now+ms});return id;},clearTimeout(i){timers.delete(i);},addEventListener:d.addEventListener,__epicTV004:{bufferTarget:()=>target}};
 class Hls {constructor(k,config={}){this.config=Object.assign({backBufferLength:Infinity,liveBackBufferLength:null,maxBufferLength:30,maxMaxBufferLength:600},config);this.currentLevel=0;this.levels=[{bitrate:3000000,details:{live:k==='live',targetduration:6}}];}attachMedia(v){this.media=v;return 7;}}
 Hls.version=version;w.Hls=Hls;const original=Hls.prototype.attachMedia,api=factory(w,true,h=>h.constructor.version==="1.5.20");
 function emit(n,v){(events[n]||[]).forEach(f=>f({type:n,target:v||d}));}
 function start(k,config={},reuse){let v=reuse||{tagName:'VIDEO',paused:false,ended:false,seeking:false,error:null,isConnected:true,currentSrc:'blob:test',currentTime:300,playbackRate:1,readyState:4,duration:k==='live'?Infinity:200000,behind:250,ahead:30,frames:500,get buffered(){return {length:1,start:()=>Math.max(0,this.currentTime-this.behind),end:()=>this.currentTime+this.ahead}},getVideoPlaybackQuality(){return {totalVideoFrames:this.frames,droppedVideoFrames:0}}};let h=new Hls(k,config);assert.equal(h.attachMedia(v),7);target={video:v,kind:k};emit('playing',v);return {v,h};}
 function advance(seconds,v,evict){for(let i=0;i<seconds;i+=10){if(v&&!v.paused&&!v.seeking){v.currentTime+=10;v.frames+=250;v.behind+=10;if(evict&&Number.isFinite(evict.config.backBufferLength))v.behind=Math.min(v.behind,evict.config.backBufferLength+6);}now+=10000;for(const [key,t] of Array.from(timers)){if(t.at<=now){timers.delete(key);t.fn();}}assert(timers.size<=1,'one bounded timer with diagnostics closed');}}
 return {w,d,api,emit,start,advance,storage,original,timers,setTarget:x=>target=x,writes:()=>writes, jump(seconds,v){now+=seconds*1000;v.currentTime+=seconds;v.frames+=seconds*25;for (const [key,t] of Array.from(timers)){if(t.at<=now){timers.delete(key);t.fn();}}}};
}




function ok(n){console.log('PASS',n)}
for(const cfg of [{backBufferLength:0},{liveBackBufferLength:0}]){
 let f=fixture(),{v,h}=f.start('live',cfg),key=cfg.liveBackBufferLength===0?'liveBackBufferLength':'backBufferLength';f.advance(90,v);assert.equal(h.config[key],180);f.api.mode('off');assert.equal(h.config[key],0);ok('zero is disabled; finite policy applied and literal zero restored: '+key);
}
for(const transition of ['pause','mode','seek','visibility','freeze']){
 let f=fixture(),{v,h}=f.start('live');v.currentTime=1000;v.behind=600;h.levels[0].bitrate=20000000;f.advance(70,v);let before=f.api.snapshot().current.mib;
 if(transition==='pause'){v.paused=true;f.emit('pause',v);}else if(transition==='mode'){f.api.mode('observe');}else if(transition==='seek'){v.seeking=true;f.emit('seeking',v);}else if(transition==='visibility'){f.d.hidden=true;f.emit('visibilitychange');}else f.emit('freeze');
 h.levels[0].bitrate=2000000;v.paused=false;v.seeking=false;f.d.hidden=false;if(transition==='mode')f.api.mode('auto');else if(transition==='visibility')f.emit('visibilitychange');else if(transition==='freeze')f.emit('resume');f.emit('playing',v);f.advance(10,v);
 assert(f.api.snapshot().current.mib>=before,'high bitrate envelope retained');assert.equal(h.config.backBufferLength,Infinity);f.advance(260,v);v.behind=90;f.advance(10,v);assert(f.api.snapshot().current.mib<before/5,'release envelope only after eviction');ok('rate memory '+transition);
}
{
 let f=fixture(),{v,h}=f.start('live');h.levels[0].bitrate=20000000;f.advance(70,v);v.currentSrc='blob:new';h.levels[0].bitrate=2000000;v.behind=0;f.emit('emptied',v);f.emit('playing',v);f.advance(10,v);assert(f.api.snapshot().current.mib<30);ok('new source can release stale bitrate envelope');
}
{
 let f=fixture(),{v,h}=f.start('live');f.advance(70,v);const fake={currentTime:0,frames:0};f.jump(25,fake);assert.equal(h.config.backBufferLength,180);f.jump(25,fake);assert.equal(h.config.backBufferLength,Infinity);assert.equal(f.api.snapshot().rollbacks,1);ok('two late stationary samples restore policy; single late healthy sample not enough');
}
{
 let f=fixture(),{v,h}=f.start('live');f.api.update('live','future',90);f.advance(70,v);Object.defineProperty(h.config,'backBufferLength',{writable:false});f.api.mode('off');assert.equal(h.config.maxBufferLength,30);assert.equal(f.api.snapshot().restoreFailures,1);assert(f.api.snapshot().restoreWarning);Object.defineProperty(h.config,'backBufferLength',{writable:true});f.api.mode('auto');f.advance(10,v);assert.equal(h.config.backBufferLength,Infinity);f.advance(70,v);assert.equal(h.config.backBufferLength,180);ok('locked rear does not prevent independent future restoration; retry safely when writable');
}
{
 let f=fixture(),{v,h}=f.start('live');f.api.update('live','future',90);f.advance(70,v);h.currentLevel=-1;h.config.frontBufferFlushThreshold=45;f.advance(10,v);assert.equal(h.config.maxBufferLength,30);assert.equal(h.config.backBufferLength,Infinity);h.currentLevel=0;f.advance(100,v);assert.equal(h.config.maxBufferLength,30);assert.equal(h.config.backBufferLength,Infinity);ok('front eviction protection immediately at next sample even when level missing');
}
{
 let f=fixture(),{v,h}=f.start('live');f.api.update('live','behind',90);f.advance(80,v,h);let writes=f.writes();for(let i=0;i<5;i++)assert(f.api.update('live','behind',90));assert.equal(h.config.backBufferLength,90);assert.equal(f.writes(),writes);ok('no-op manual edits preserve active calibration and storage');
}
for(const poll of [false,true]){
 let f=fixture(),{v,h}=f.start('live');f.advance(90,v,h);v.currentSrc='blob:new';v.error={code:3};if(poll)f.jump(10,v);else f.emit('error',v);assert.equal(f.api.snapshot().rollbacks,0);assert.equal(f.api.snapshot().settings.incident,null);assert.equal(h.config.backBufferLength,Infinity);ok('new-source error not attributed to previous calibration '+(poll?'poll':'event'));
}
{
 let f=fixture(),{v,h}=f.start('live',{maxBufferSize:60000000});h.levels[0].bitrate=3000000;h.levels[1]={bitrate:1500000,maxBitrate:1500000};h.loadLevel=1;f.advance(70,v,h);assert.equal(f.api.snapshot().current.effective,320);ok('future forecast uses load-level bitrate');
}
