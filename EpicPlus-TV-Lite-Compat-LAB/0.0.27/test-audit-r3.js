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
{
 let f=fixture(),{v,h}=f.start('live');f.advance(70,v,h);assert.equal(h.config.backBufferLength,180);f.api.mode('off');assert.equal(h.config.backBufferLength,Infinity);assert.equal(f.api.snapshot().hook,false);f.api.mode('auto');f.advance(180,v,h);assert.equal(h.config.backBufferLength,180);ok('off and auto on same HLS instance without attachment');
}
{
 let f=fixture(),{v,h}=f.start('live');f.advance(70,v,h);f.emit('freeze');assert.equal(h.config.backBufferLength,Infinity);f.emit('resume');f.advance(120,v,h);assert.equal(h.config.backBufferLength,180);ok('freeze and resume preserve weak binding');
}
{
 let f=fixture(),{v,h}=f.start('live');f.advance(70,v,h);f.jump(25,v);assert.equal(h.config.backBufferLength,180);assert.equal(f.api.snapshot().rollbacks,0);f.advance(120,v,h);assert.equal(h.config.backBufferLength,180);ok('healthy 25 second scheduler gap does not roll back');
}
{
 let f=fixture(),{v,h}=f.start('live');f.advance(70,v,h);v.ahead=1;v.readyState=2;f.emit('waiting',v);assert.equal(h.config.backBufferLength,Infinity);v.currentSrc='blob:new';v.ahead=30;v.readyState=4;f.emit('playing',v);f.advance(120,v,h);assert.equal(h.config.backBufferLength,180);ok('new generation of same engine releases previous rollback latch');
}
{
 let f=fixture(),{v,h}=f.start('live');v.behind=0;v.currentTime=0;h.levels[0].bitrate=8000000;f.advance(720,v);let s=f.api.snapshot();assert(s.current.mib>192&&s.current.projection<=192&&s.settings.learned.live.behind===180&&f.writes()===0&&!s.settings.confirmed.live&&!s.current.verified);ok('never learns when eviction is not observed and budget is exceeded');
}
{
 let f=fixture(),{v,h}=f.start('live');v.behind=0;v.currentTime=0;h.levels[0].bitrate=1500000;v.ahead=320;f.advance(70,v,h);assert.equal(h.config.backBufferLength,180);ok('large front reserve does not enlarge rear hold');
}
{
 let f=fixture(),{v,h}=f.start('live');v.behind=600;v.currentTime=1000;h.levels[0].bitrate=20000000;f.advance(70,v);const before=f.api.snapshot().current.mib;h.levels[0].bitrate=2000000;f.advance(10,v);const after=f.api.snapshot().current.mib;assert(after>=before);assert.equal(h.config.backBufferLength,Infinity);f.advance(200,v);v.behind=90;f.advance(10,v);assert(f.api.snapshot().current.mib<after/5);ok('old high-rate segments keep estimate conservative until evicted');
}
{
 let f=fixture(),{v,h}=f.start('live');f.advance(70,v,h);h.currentLevel=-1;f.advance(10,v);assert.equal(h.config.backBufferLength,180);h.currentLevel=0;f.advance(70,v);assert.equal(h.config.backBufferLength,180);ok('transient missing ABR level does not remove current safe cap');
}
{
 let g=fixture(),p=g.start('live');p.h.levels[0].bitrate=8000000;p.v.behind=0;p.v.currentTime=0;p.v.getVideoPlaybackQuality=()=>({totalVideoFrames:500,droppedVideoFrames:0});g.advance(930,p.v,p.h);let s=g.api.snapshot();assert.equal(s.settings.learned.live.behind,180);assert(!s.settings.confirmed.live);assert.equal(s.current.frames,500);ok('available nonadvancing frames prevent stable certification');
}
{
 let f=fixture(),{v,h}=f.start('live',{maxBufferSize:60000000,maxMaxBufferLength:600});h.levels[0].bitrate=1500000;v.currentTime=0;v.behind=0;v.ahead=30;f.advance(70,v,h);let s=f.api.snapshot();assert.equal(s.current.effective,320);assert.equal(s.current.projection,92);ok('forecast includes native effective future target instead of minimum alone');
}
for(let raw of [JSON.stringify({schema:2,mode:'off'}),'x'.repeat(4097),'{',JSON.stringify({schema:1,mode:'auto'})]){
 const f=fixture({'__epic_own_buffer_v001':raw}),{v,h}=f.start('live');f.advance(100,v,h);assert.equal(f.api.snapshot().settings.mode,'observe');assert.equal(h.config.backBufferLength,Infinity);assert.equal(f.writes(),0);
}
ok('all four incompatible stored configurations fail closed without overwrite');
{
 let f=fixture(),{v,h}=f.start('live',{frontBufferFlushThreshold:45});f.api.update('live','future',90);f.advance(70,v,h);assert.equal(h.config.maxBufferLength,30);assert(f.api.snapshot().current.frontSensitive);ok('finite HLS front-flush threshold leaves original future policy untouched');
}
{
 let f=fixture(),{v,h}=f.start('live');f.advance(70,v,h);v.error={code:3};f.jump(10,v);assert.equal(h.config.backBufferLength,Infinity);assert.equal(f.api.snapshot().rollbacks,1);assert.equal(f.api.snapshot().settings.incident.reason,'error');const other=fixture(f.storage);assert.equal(other.api.snapshot().settings.incident.reason,'error');ok('poll-only terminal error classified and retained across storage reload');
}
{
 let f=fixture(),{v,h}=f.start('live');f.api.update('live','behind',210);f.advance(70,v,h);f.api.update('film','behind',750);assert.equal(h.config.backBufferLength,210);ok('change inactive profile during manual mode leaves live policy untouched');
}
{
 let f=fixture(),{v,h}=f.start('live');f.api.clockChanged(v,true);assert.equal(f.timers.size,0);for(let i=0;i<80;i++){f.jump(10,v);f.api.sharedSample(v,[v.currentTime,250,30,0,v.currentTime-250,v.currentTime+30,1,v.frames,0]);}assert.equal(f.api.snapshot().sharedTicks,80);assert.equal(f.api.snapshot().localTicks,0);assert.equal(h.config.backBufferLength,180);f.api.clockChanged(v,false);assert.equal(f.timers.size,1);f.api.mode('off');assert.equal(f.timers.size,0);ok('single shared clock, fallback takeover and disabled cleanup');
}
{
 let f=fixture(),{v,h}=f.start('live');f.advance(70,v,h);h.levels[0].details.live=false;f.advance(10,v);assert.equal(h.config.backBufferLength,Infinity);assert(!f.api.snapshot().current.applied);ok('a real live/VOD mismatch restores policy, unlike a missing level');
}
{
 let f=fixture(),{v,h}=f.start('live');f.api.update('live','behind',210);f.advance(70,v,h);v.ahead=1;v.readyState=2;f.emit('waiting',v);assert.equal(h.config.backBufferLength,Infinity);v.ahead=30;v.readyState=4;f.api.update('film','behind',750);f.api.recover('series',true);f.advance(120,v,h);assert.equal(h.config.backBufferLength,Infinity);ok('unrelated profile edits preserve the active protection latch');
}
