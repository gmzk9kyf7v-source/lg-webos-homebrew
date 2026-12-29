'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'source/06a-live-guard.js.part'),'utf8');
const make=vm.runInNewContext(src+'\nmakeLiveGuard');
function model(options={}){
 let now=0,timer=null,next=0,listening=false,active=true,online=true,visible=true,clock=100,seekCalls=0,playCalls=0,behind=12,ahead=20,offset=0,windowStart=0,seekableEnd=()=>clock+ahead+10;
 let frozen=false,failSeek=false,failPlay=false,rangeOverride=null,verifyHook=null;
 const makeRanges=x=>({length:x.length,start:i=>x[i][0],end:i=>x[i][1]});
 const video={duration:options.finite?3600:Infinity,paused:false,ended:false,error:null,seeking:false,playbackRate:1,readyState:4,currentSrc:'blob:fixture',attr:'blob:fixture',getAttribute(){return this.attr;},get currentTime(){return clock;},set currentTime(v){seekCalls++;if(failSeek)throw Error('seek rejected');clock=v;guard.event(video,'seeking');guard.event(video,'seeked');}, get buffered(){return makeRanges(rangeOverride||[[Math.max(0,clock-behind),clock+ahead]]);},get seekable(){return makeRanges([[windowStart,seekableEnd()]]);},play(){playCalls++;return failPlay?Promise.reject(Error('play refused')):Promise.resolve();}};
 const guard=make({now:()=>now,set:(cb,ms)=>{assert(!timer,'only one timer');timer={cb,at:now+ms,id:++next};return timer.id},clear:id=>{if(timer&&timer.id===id)timer=null;},valid:v=>active&&v===video,verify:()=>{if(verifyHook)verifyHook();return visible;},online:()=>online,listen(on){assert.notEqual(on,listening,"listener lifetime mismatch");listening=on;}});
 function step(ms=10000){const old=now;now+=ms;if(!frozen&&!video.paused&&!video.ended){clock+=(now-old)/1000*video.playbackRate;if(options.moving)windowStart=Math.max(0,clock-70);}
 if(timer&&timer.at<=now){const cb=timer.cb;timer=null;cb();}}
 function run(seconds){for(let i=0;i<seconds/10;i++)step();}
 return {video,guard,step,run,freeze(v=true){frozen=v},active(v){active=v},online(v){online=v},visible(v){visible=v},input(){guard.input()},setBehind(v){behind=v},setAhead(v){ahead=v},edge(v){seekableEnd=()=>clock+v},range(x){rangeOverride=x},verifyHook(fn){verifyHook=fn},failSeek(){failSeek=true},failPlay(){failPlay=true},clock(v){clock=v},get seeks(){return seekCalls},get plays(){return playCalls},get timer(){return timer},get listening(){return listening},get now(){return now}};
}
function ready(opts){let m=model(opts);m.guard.arm(m.video);m.run(30);return m;}
function assertNo(name,fn){let m=ready();m.freeze();fn(m);m.run(120);assert.equal(m.seeks,0,name);assert.equal(m.plays,0,name);console.log('PASS',name);}
let m=ready();m.run(21600);assert.equal(m.seeks,0);assert(m.guard.report().includes('ventana 14340s'));assert(m.guard.summary()[0]>=360);assert(m.timer);console.log('PASS 6h virtual stable live, rolling 240 timestamps, one timer',m.guard.report());
m=ready();m.run(7170);m.freeze();const old=m.video.currentTime;m.run(30);assert.equal(m.seeks,0);m.run(10);assert.equal(m.seeks,1);assert.equal(m.plays,1);assert.equal(m.video.currentTime,old+.25);m.freeze(false);m.run(20);assert(m.guard.report().includes('reloj vuelve a avanzar'));m.freeze();m.run(110);assert.equal(m.seeks,2);m.freeze(false);m.run(20);m.freeze();m.run(600);assert.equal(m.seeks,2);assert.equal(m.plays,2);console.log('PASS 2h freeze, controlled 0.25s seek, confirmation after clock progress and session cap',m.guard.report());
m=ready({finite:true,moving:true});m.freeze();m.run(40);assert.equal(m.seeks,1);console.log('PASS finite duration moving seekable range in explicitly validated live context');
m=ready({finite:true});m.freeze();m.run(120);assert.equal(m.seeks,0);console.log('PASS finite nonmoving seekable range: no recovery');
assertNo('network offline',m=>m.online(false));
assertNo('no buffered content',m=>m.setAhead(0));
assertNo('insufficient ready state',m=>m.video.readyState=1);
assertNo('time-shifted away from edge',m=>m.edge(120));
assertNo('not the visible video',m=>m.visible(false));
assertNo('source replaced',m=>m.video.currentSrc='blob:another');
assertNo('src attribute replaced',m=>m.video.attr='blob:another');
assertNo('removed / hidden / VOD scope',m=>m.active(false));
assertNo('ended',m=>{m.video.ended=true;m.guard.event(m.video,'ended');assert(!m.timer);});
assertNo('paused',m=>{m.video.paused=true;m.guard.event(m.video,'pause');assert(!m.timer);});
assertNo('error',m=>{m.video.error={code:3};m.guard.event(m.video,'error');assert(!m.timer);});
assertNo('seeking',m=>{m.video.seeking=true;m.guard.event(m.video,'seeking');assert(!m.timer);});
assertNo('non-normal playback speed',m=>m.video.playbackRate=1.5);
assertNo('fragmented data outside playhead',m=>m.range([[0,1],[2,3]]));
assertNo('oversized range list',m=>m.range(Array.from({length:21},(_,i)=>[i*2,i*2+1])));
assertNo('malformed range',m=>m.range([[NaN,Infinity]]));
m=ready();m.freeze();for(let i=0;i<12;i++){m.input();m.step();}assert.equal(m.seeks,0);m.run(20);assert.equal(m.seeks,1);console.log('PASS recent input prevents recovery');
m=ready();m.freeze();m.step(120000);m.run(120);assert.equal(m.seeks,0);console.log('PASS sleep/timer gap invalidates stall measurement');
m=ready();m.freeze();m.verifyHook(()=>m.video.paused=true);m.run(40);assert.equal(m.seeks,0);console.log('PASS revalidation after visibility check');
m=ready();m.freeze();m.failSeek();m.run(40);assert.equal(m.seeks,1);assert.equal(m.plays,0);m.run(600);assert.equal(m.seeks,1);assert(m.guard.report().includes('salto rechazado'));console.log('PASS rejected seek no play or retry without progress');
m=ready();m.freeze();m.failPlay();m.run(40);assert.equal(m.seeks,1);m.run(600);assert.equal(m.seeks,1);console.log('PASS rejected play does not loop');
m=ready();m.run(7200);m.setBehind(7000);m.run(60);assert(m.guard.summary()[1]>=7000);assert.equal(m.seeks,0);console.log('PASS growing retained buffer measured but not deleted',m.guard.report());
m=ready();m.guard.stop('salida');assert(!m.timer);m.run(60);assert.equal(m.seeks,0);console.log('PASS teardown cancels timer and releases video reference');
m=model();m.active(false);m.guard.arm(m.video);assert(!m.timer);console.log('PASS no timer outside verified player');
m=ready();for(let x=0;x<1500;x++){m.video.src='blob:fixture-'+x;m.video.currentSrc=m.video.src;m.guard.event(m.video,'loadstart');m.guard.event(m.video,'playing');m.run(30);m.guard.event(m.video,'pause');assert(!m.timer&&!m.listening);m.guard.event(m.video,'playing');assert(m.timer&&m.listening);}assert.equal(m.seeks,0);m.guard.stop('salida');assert(!m.timer&&!m.listening);console.log('PASS 1,500 source generations, 6,000+ events and one live timer; no unwanted recovery');
m=ready();m.run(86400);assert.equal(m.seeks,0);assert(m.guard.report().includes('ventana 14340s'));assert(m.guard.summary()[0]>=1440);console.log('PASS 24h additional virtual time, bounded window and zero unwanted recovery');
console.log('ALL PASS');
