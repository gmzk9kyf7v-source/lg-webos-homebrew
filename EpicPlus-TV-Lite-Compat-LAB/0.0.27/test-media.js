'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness');
const root=__dirname,portal='https://epictvparaiphone.top/iphone/',flags='--harmony-nullish --harmony-optional-chaining';
const now=fs.readFileSync(path.join(root,'packed/service/early-script.js'),'utf8'),sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
function check(name,ok){console.log(ok?'PASS':'FAIL',name);if(ok)pass++;else fail++;}
const media=fs.readFileSync(path.join(root,'../lg-official-lab/video-lab/test.webm')).toString('base64');
const fixture=`<!doctype html><meta charset=utf-8><style>body{margin:0} .pantalla{position:relative;width:480px;height:270px;margin:12px;background:black} video{width:100%;height:100%;display:block}</style><main><div class="pantalla"><video id="real" autoplay muted playsinline src="data:video/webm;base64,${media}"></video></div>
<div class="pantalla" id="blockedBox"><video id="blocked" muted autoplay></video></div><div class="pantalla"><video id="unmuted" autoplay></video></div><div class="pantalla"><video id="manual" muted></video></div><button id="outside">Other action</button></main><script>
window.calls={blocked:0,unmuted:0,manual:0};window.videoEvent=function(id){document.getElementById(id).dispatchEvent(new Event('canplay'));};['blocked','unmuted','manual'].forEach(function(id){var v=document.getElementById(id);Object.defineProperty(v,'readyState',{get:function(){return 2;}});if(id!=='unmuted')v.muted=true;});window.playTest=function(){videoEvent('blocked');videoEvent('blocked');videoEvent('unmuted');videoEvent('manual');};window.report=function(){return __epicTV004.snapshot().join('\\n');};
</script>`;
const mock=`if(location.origin==='https://epictvparaiphone.top'){var playNative=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(this.id==='blocked'||this.id==='manual'||this.id==='unmuted'){window.calls[this.id]++;if(this.id==='blocked'&&window.calls.blocked===1)return Promise.reject(new DOMException('test policy','NotAllowedError'));return Promise.resolve();}return playNative.apply(this,arguments);};}`;
(async()=>{let b=new Browser('media004-'+Date.now(),flags);try{const t=await b.tab({source:mock+'\n'+now,fixture});await t.nav(portal);await sleep(700);
 check('real muted autoplay on original synthetic WebM without user click',await t.ev("real.currentTime>0&&!real.paused&&real.videoWidth===480"));
 await t.ev('playTest()');await sleep(100);
 check('bounded initial retry only for declared muted autoplay',await t.ev('calls.blocked===1&&calls.unmuted===0&&calls.manual===0'));
 check('reports NotAllowedError accurately, does not fake success',await t.ev("report().indexOf('Autoplay bloqueos 1')>=0&&report().indexOf('NotAllowedError')>=0"));
 // synthetic events cannot cause a retry; unrelated trusted click cannot start hidden/other media.
 await t.ev("blocked.dispatchEvent(new MouseEvent('click',{bubbles:true}));videoEvent('blocked')");await sleep(100);
 check('synthetic action and repeated canplay do not bypass autoplay',await t.ev('calls.blocked===1'));
 let p=await t.ev("(function(){outside.scrollIntoView({block:'center'});var r=outside.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()");
 await t.cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});await t.cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});await sleep(100);
 check('unrelated interaction does not start blocked video',await t.ev('calls.blocked===1'));
 p=await t.ev("(function(){blocked.scrollIntoView({block:'center'});var r=blocked.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()");
 for(let i=0;i<2;i++){await t.cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});await t.cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});await sleep(100);}
 check('actual action on declared muted preview retries at most once',await t.ev("calls.blocked===2&&report().includes('reintentos por acción 1')&&calls.manual===0&&calls.unmuted===0"));
 await sleep(2200);const v=await t.ev("(function(){var q=real.getVideoPlaybackQuality?real.getVideoPlaybackQuality():{totalVideoFrames:real.webkitDecodedFrameCount,droppedVideoFrames:real.webkitDroppedFrameCount};return {frames:q.totalVideoFrames,dropped:q.droppedVideoFrames,time:real.currentTime,ended:real.ended,muted:real.muted};})()");
 console.log('REAL_VIDEO',v);check('complete original media, unchanged mute and no dropped frames',v.frames===75&&v.dropped===0&&v.ended&&v.muted);check('no unexpected exceptions',t.errors.length===0);
 }finally{b.close();}console.log('TOTAL',pass,'PASS',fail,'FAIL');if(fail)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});
