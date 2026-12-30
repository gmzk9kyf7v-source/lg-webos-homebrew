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
function out(name, data){console.log(JSON.stringify({name,...data}));}
function state(f,h){let s=f.api.snapshot();return {rear:String(h.config.backBufferLength),future:h.config.maxBufferLength,status:s.status,rollbacks:s.rollbacks,interruptions:s.interruptions,mode:s.settings.mode,mib:s.current&&s.current.mib,verified:s.current&&s.current.verified,confirmed:s.settings.confirmed.live,learned:s.settings.learned.live.behind,stable:s.settings.stable.live.behind,writes:f.writes(),timers:f.timers.size,active:s.active,incident:s.settings.incident};}
{
 const f=fixture(),{v,h}=f.start('live',{backBufferLength:0});f.advance(90,v,h);out('zero_backbuffer_is_disabled_in_HLS_but_R3_treats_as_stricter',state(f,h));
}
{
 const f=fixture(),{v,h}=f.start('live',{liveBackBufferLength:0});f.advance(90,v,h);out('zero_live_backbuffer_is_disabled_but_R3_observes',{...state(f,h),liveRear:h.config.liveBackBufferLength});
}
{
 const f=fixture(),{v,h}=f.start('live');v.currentTime=1000;v.behind=600;h.levels[0].bitrate=20000000;f.advance(70,v);const before=state(f,h);v.paused=true;f.emit('pause',v);h.levels[0].bitrate=2000000;v.paused=false;f.emit('playing',v);f.advance(10,v);out('old_high_rate_segments_after_pause_resume',{before,after:state(f,h),behind:v.behind});
}
{
 const f=fixture(),{v,h}=f.start('live');v.currentTime=1000;v.behind=600;h.levels[0].bitrate=20000000;f.advance(70,v);const before=state(f,h);f.api.mode('observe');h.levels[0].bitrate=2000000;f.api.mode('auto');f.advance(10,v);out('old_high_rate_segments_after_mode_change',{before,after:state(f,h),behind:v.behind});
}
{
 const f=fixture(),{v,h}=f.start('live');f.advance(70,v,h);const before=state(f,h);const fake={currentTime:0,frames:0};for(let i=0;i<8;i++)f.jump(25,fake);out('stationary_media_with_healthy_reserve_and_repeated_late_samples',{before,after:state(f,h),wallSeconds:200,mediaTime:v.currentTime});
}
{
 const f=fixture(),{v,h}=f.start('live');f.api.update('live','future',90);f.advance(70,v,h);const before=state(f,h);Object.defineProperty(h.config,'backBufferLength',{writable:false});f.api.mode('off');out('nonwritable_rear_prevents_restoration_of_future_even_when_writable',{before,after:state(f,h),rearWritable:Object.getOwnPropertyDescriptor(h.config,'backBufferLength').writable,futureWritable:Object.getOwnPropertyDescriptor(h.config,'maxBufferLength').writable});
}
{
 const f=fixture(),{v,h}=f.start('live');f.api.update('live','future',90);f.advance(70,v,h);const before=state(f,h);h.currentLevel=-1;h.config.frontBufferFlushThreshold=45;f.advance(60,v,h);const unknown=state(f,h);h.currentLevel=0;f.advance(10,v,h);out('front_threshold_activated_while_level_unknown',{before,unknown,after:state(f,h)});
}
{
 const f=fixture(),{v,h}=f.start('live');f.api.update('live','behind',90);f.advance(80,v,h);const before=state(f,h);for(let i=0;i<5;i++)f.api.update('live','behind',90);out('no_op_slider_writes_and_withdraws_active_policy',{before,after:state(f,h)});
}
{
 const f=fixture(),{v,h}=f.start('live');f.advance(90,v,h);const before=state(f,h);v.currentSrc='blob:new';v.error={code:3};f.emit('error',v);out('source_change_error_attributed_to_previous_calibration',{before,after:state(f,h)});
}
{
 const f=fixture(),{v,h}=f.start('live');v.currentTime=0;v.behind=0;h.levels[0].bitrate=18000000;f.advance(1000,v,h);const before=state(f,h);v.currentSrc='blob:low';h.levels[0].bitrate=1000000;v.currentTime=0;v.behind=0;f.emit('playing',v);f.advance(1000,v,h);out('learned_rear_only_decreases_across_fresh_low_rate_generation',{before,after:state(f,h)});
}
{
 const f=fixture(),{v,h}=f.start('live');f.advance(80,v,h);const before=state(f,h);v.getVideoPlaybackQuality=()=>({totalVideoFrames:500,droppedVideoFrames:0});f.advance(120,v,h);out('frozen_frames_clock_advancing_while_policy_remains_active',{before,after:state(f,h)});
}
