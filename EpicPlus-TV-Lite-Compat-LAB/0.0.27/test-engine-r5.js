'use strict';
// All synthetic, including MediaSource state and timer. Actual upstream HLS methods
// are used to verify signatures/ownership; no test override used for engine cases.
const assert=require('assert'),factory=require('./packed/service/buffer-script');
const Hls=require('../compare-lab/hls/hls.min.js');
const fs=require('fs'),vm=require('vm'),{createRequire}=require('module'),path=require('path');
function fixture(opts={}){
 let now=0,id=0,n=0,timers=new Map(),target=null,events={};let d={hidden:false,readyState:'loading',addEventListener(e,fn){(events[e]||(events[e]=[])).push(fn);}};
 class MS {constructor(){this.readyState='open';this.sourceBuffers=[];} addEventListener(){} addSourceBuffer(){let b={};this.sourceBuffers.push(b);return b;} removeSourceBuffer(b){this.sourceBuffers.splice(this.sourceBuffers.indexOf(b),1);}}
 const U={createObjectURL(){return 'blob:fixture-'+(++n);},revokeObjectURL(){}};
 let w={document:d,navigator:{onLine:true},performance:{now:()=>now},localStorage:{getItem(){return null;},setItem(){}},setTimeout(fn,ms){timers.set(++id,{fn,at:now+ms});return id;},clearTimeout(i){timers.delete(i);},addEventListener:d.addEventListener,__epicTV004:{bufferTarget:()=>target},MediaSource:MS,URL:U};
 if(!opts.late)w.Hls=Hls;const original=Hls.prototype.attachMedia,trigger=Hls.prototype.trigger,create=U.createObjectURL,add=MS.prototype.addSourceBuffer;
 let api;function boot(){api=factory(w,true);return api;}if(!opts.late)boot();
 function v(k){return {tagName:'VIDEO',paused:false,ended:false,seeking:false,error:null,isConnected:true,currentSrc:'',currentTime:0,playbackRate:1,readyState:4,duration:k==='live'?Infinity:200000,behind:0,ahead:30,frames:500,canPlayType:()=> 'maybe',get buffered(){return {length:1,start:()=>Math.max(0,this.currentTime-this.behind),end:()=>this.currentTime+this.ahead}},getVideoPlaybackQuality(){return {totalVideoFrames:this.frames,droppedVideoFrames:0}}};}
 function emit(e,v){(events[e]||[]).forEach(fn=>fn({type:e,target:v||d}));}
 function play(v,k){target={video:v,kind:k};emit('playing',v);}
 function attach(v,k){let h=new Hls({enableWorker:false,debug:false,backBufferLength:Infinity});h.removeAllListeners();Object.defineProperties(h,{currentLevel:{get:()=>0},levels:{configurable:true,get:()=>[{bitrate:3000000,details:{live:k==='live',targetduration:6}}]}});h.attachMedia(v);let b=h.bufferController,ms=new MS();v.currentSrc=U.createObjectURL(ms);b.media=v;b.mediaSource=ms;b._objectUrl=v.currentSrc;b.sourceBuffer={video:ms.addSourceBuffer('video/mp4'),audio:ms.addSourceBuffer('audio/mp4')};return h;}
 function advance(s,v,h,trim=true){for(let i=0;i<s;i+=10){v.currentTime+=10;v.behind+=10;v.frames+=250;if(trim&&h&&isFinite(h.config.backBufferLength))v.behind=Math.min(v.behind,h.config.backBufferLength+6);now+=10000;for(const [k,t] of Array.from(timers)){if(t.at<=now){timers.delete(k);t.fn();}}assert(timers.size<=1);}}
 function end(){api.mode('off');assert.strictEqual(U.createObjectURL,create);assert.strictEqual(MS.prototype.addSourceBuffer,add);assert.strictEqual(Hls.prototype.attachMedia,original);assert.strictEqual(Hls.prototype.trigger,trigger);assert.equal(timers.size,0);}
 return {w,d,MS,U,v,attach,play,advance,get api(){return api},boot,end,emit};
}
function ok(x){console.log('PASS',x)}
{
 let f=fixture(),v=f.v('film');v.currentSrc='https://example.invalid/stream.m3u8?secret=DO_NOT_LOG';f.play(v,'film');f.advance(5400,v);let s=f.api.snapshot();assert.equal(s.current.engine,'HLS nativo probable');assert(!s.current.applied);assert.equal(s.current.mib,null);assert(!JSON.stringify(s).includes('DO_NOT_LOG'));f.end();ok('90 min native HLS model, no actuator and no URL/secret in snapshot');
}
{
 let f=fixture(),v=f.v('film'),ms=new f.MS();v.currentSrc=f.U.createObjectURL(ms);ms.addSourceBuffer('video/mp4');ms.addSourceBuffer('audio/mp4');f.play(v,'film');f.advance(100,v);let s=f.api.snapshot();assert(s.current.evidence.mse);assert.equal(s.current.evidence.tracks,2);assert(!s.current.applied);assert(!s.current.evidence.verified);f.end();ok('unknown MSE mapped to actual video, 2 track count, no deletion');
}
{
 let f=fixture(),v=f.v('live'),h=f.attach(v,'live');f.play(v,'live');f.advance(120,v,h);let s=f.api.snapshot();assert(s.current.evidence.verified);assert.equal(h.config.backBufferLength,180);assert.equal(h.config.maxBufferLength,30);h.bufferController.sourceBuffer.audio={};f.advance(10,v,h);assert.equal(h.config.backBufferLength,Infinity);assert(!f.api.snapshot().current.applied);f.end();ok('reference HLS verified and foreign audio track swap immediately restores owned settings');
}
{
 let f=fixture(),v=f.v('live'),h=f.attach(v,'live');h.bufferController.trimBuffers=function(){};f.play(v,'live');f.advance(180,v,h);assert.equal(h.config.backBufferLength,Infinity);assert(!f.api.snapshot().current.evidence.verified);f.end();ok('same HLS version altered implementation blocked');
}
{
 let f=fixture({late:true}),v=f.v('live'),h=f.attach(v,'live');f.w.Hls=Hls;f.boot();f.play(v,'live');f.advance(10,v,h);h.trigger(Hls.Events.FRAG_CHANGED,{});f.advance(100,v,h);assert(f.api.snapshot().current.evidence.verified);assert.equal(h.config.backBufferLength,180);f.end();ok('late lexical HLS instance discovered through bounded verified event probe');
}
{
 let f=fixture(),v=f.v('film'),h=f.attach(v,'film');v.currentTime=v.behind=5169.8;f.play(v,'film');f.advance(70,v,h);let s=f.api.snapshot();assert(s.current.ramp);assert(h.config.backBufferLength>4800);let last=h.config.backBufferLength;f.advance(24*3600,v,h);s=f.api.snapshot();assert(s.current.verified);assert.equal(h.config.backBufferLength,600);assert(s.current.behind<=606);assert(s.samples.length<=60);assert.equal(s.rollbacks,0);f.end();ok('24h model with initial 86min backlog: staged '+last+' -> 600s, verified and bounded history');
}
{
 let f=fixture(),v=f.v('film'),h=f.attach(v,'film');v.currentTime=v.behind=5169.8;f.play(v,'film');f.advance(70,v,h,false);let first=h.config.backBufferLength;assert(first>4800&&isFinite(first));f.advance(300,v,h,false);assert.equal(h.config.backBufferLength,Infinity);assert(!f.api.snapshot().current.applied);f.end();ok('86min backlog with no eviction: timeout, restore, do not repeat');
}
{
 let f=fixture(),v=f.v('live'),h=f.attach(v,'live');f.play(v,'live');f.advance(120,v,h);let prev=h.config.backBufferLength;assert.equal(prev,180);v.currentSrc='blob:foreign';f.advance(90,v,h);assert.equal(h.config.backBufferLength,Infinity);assert(!f.api.snapshot().current.evidence.verified);f.end();ok('source switched under same HLS instance: no stale ownership');
}
{
 let f=fixture(),v=f.v('live');for(let i=0;i<1000;i++){let ms=new f.MS();f.U.createObjectURL(ms);ms.addSourceBuffer('video/mp4');}v.currentSrc='blob:fixture-1';f.play(v,'live');f.advance(60,v);assert(!f.api.snapshot().current.evidence.mse);f.end();ok('1000 MSE generations, bounded metadata window and native methods restored');
}
{
 let f=fixture(),v=f.v('live'),h=f.attach(v,'live');Object.defineProperty(h,'levels',{get:()=>[{bitrate:35000000,details:{live:true,targetduration:6}}]});v.currentTime=v.behind=320;f.play(v,'live');f.advance(80,v,h);assert.equal(h.config.backBufferLength,Infinity);assert(!f.api.snapshot().current.applied);f.end();ok('high-volume 4K model with late 320s reserve: rejects mass removal');
}
