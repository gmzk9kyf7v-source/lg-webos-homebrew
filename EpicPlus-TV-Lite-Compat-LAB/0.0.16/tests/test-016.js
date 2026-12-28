'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const source=fs.readFileSync(path.join(__dirname,'packed/service/early-script.js'),'utf8'), flags='--harmony-nullish --harmony-optional-chaining';
const fixture=`<!doctype html><html class="tele"><meta charset=utf-8><style>body{margin:0}#peli-pantalla{position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:90;background:#222}#peli-pantalla video{width:100%;height:100%}#preview{width:320px;height:180px}.canal-logo{width:120px;aspect-ratio:2/1}</style>
<main id="cards"><video id="preview"></video></main><div id="peli-pantalla" class="rep"><video id="mainVid"></video></div><script>
window.frameReads=0;window.probes={img:0,video:0,audio:0,storage:0};const query=Document.prototype.querySelectorAll;Document.prototype.querySelectorAll=function(s){if(probes[s]!==undefined)probes[s]++;return query.apply(this,arguments)};const orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).startsWith('__epic_own_diag_'))probes.storage++;return orig.apply(this,arguments)};
window.fake=(v,w,h)=>{v.testPaused=false;v.clock=10;v.frames=100;v.drops=0;v.buffer=10;v.ready=4;Object.defineProperties(v,{paused:{get:()=>v.testPaused,configurable:true},ended:{get:()=>false,configurable:true},videoWidth:{get:()=>w,configurable:true},videoHeight:{get:()=>h,configurable:true},readyState:{get:()=>v.ready,configurable:true},currentTime:{get:()=>v.clock,configurable:true},buffered:{get:()=>({length:1,start:()=>0,end:()=>v.clock+v.buffer}),configurable:true}});v.getVideoPlaybackQuality=()=>{frameReads++;return {totalVideoFrames:v.frames,droppedVideoFrames:v.drops}}};
fake(preview,320,180);fake(mainVid,1920,1080);
window.ins=()=>__epicTV004.snapshot("session").find(x=>x.startsWith("Incidencias vídeo:"));window.mode=()=>__epicTV004.snapshot("session").find(x=>x.startsWith("Modo:"));window.evt=(v,name)=>v.dispatchEvent(new Event(name));
window.add=()=>{for(let i=0;i<200;i++){var n=document.createElement('div');n.className='canal-logo';cards.appendChild(n)}};
window.resetProbe=()=>{probes={img:0,video:0,audio:0,storage:0};frameReads=0;};window.readProbe=()=>({...probes,frames:frameReads});
</script></html>`;
let pass=0,fail=0;function check(n,v,d){console.log(v?'PASS':'FAIL',n,d===undefined?'':JSON.stringify(d));v?pass++:fail++;}
(async()=>{let b=new Browser('016-specific-'+Date.now(),flags);try{const t=await b.tab({source,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(550);
await t.ev('evt(mainVid,"playing")');await sleep(150);
check('main player CSS scope and phase',await t.ev('mode().includes("tipo CSS")&&__epicTV004.snapshot("session").some(x=>x.startsWith("Inicio web:")&&x.includes("no acredita"))'));
await t.ev('document.getElementById("peli-pantalla").style.display="none"');await sleep(200);check('scoped style-only hide releases scope',await t.ev('mode().includes("pantalla completa no")'));
await t.ev('document.getElementById("peli-pantalla").style.display="block"');await sleep(200);check('style-only return reacquires scope without media event',await t.ev('mode().includes("tipo CSS")'));
let res=await t.ev('resetProbe();__epicTV004.snapshot("resources");readProbe()');check('resource snapshot avoids video and audio probes',res.video===0&&res.audio===0&&res.frames===0,res);
res=await t.ev('resetProbe();__epicTV004.snapshot("media");readProbe()');check('media snapshot avoids image and storage probes',res.img===0&&res.storage===0&&res.frames>0,res);
res=await t.ev('resetProbe();__epicTV004.snapshot("session");readProbe()');check('last session snapshot is scalar, no image/media/storage probes',res.img===0&&res.video===0&&res.audio===0&&res.frames===0&&res.storage===0,res);
await t.ev('evt(preview,"waiting")');await sleep(100);check('background preview waiting excluded from main incident',await t.ev('ins().includes("Incidencias vídeo: 0")'));
await t.ev('for(let j=0;j<20;j++)evt(mainVid,"waiting")');await sleep(100);check('burst coalesced, one incident',await t.ev('ins().includes("Incidencias vídeo: 1")'));
await t.ev('mainVid.clock=11;mainVid.frames=125;');await sleep(3200);let r=await t.ev('ins()');check('first short sample confirms counter advance, no playback action',r.includes("muestras breves 1")&&r.includes("avance de reloj y frames"),r);
await t.ev('mainVid.clock=12;mainVid.frames=125;');await sleep(5000);r=await t.ev('ins()');check('second short sample detects advancing clock without new frames',r.includes("muestras breves 2")&&r.includes("reloj avanza sin avance de frames"),r);
await t.ev('mainVid.clock=13;mainVid.frames=175;mainVid.drops=0;');await sleep(7200);r=await t.ev('ins()');check('three samples maximum',r.includes("muestras breves 3"),r);
let facts=await t.ev('({paused:mainVid.paused,clock:mainVid.currentTime,rate:mainVid.playbackRate,dim:[mainVid.videoWidth,mainVid.videoHeight],src:mainVid.getAttribute("src"),err:mainVid.error})');check('video controls untouched',!facts.paused&&facts.clock===13&&facts.rate===1&&facts.dim.join()=== "1920,1080"&&facts.src===null&&facts.err===null,facts);
await t.ev('for(let j=0;j<20;j++)evt(mainVid,"stalled")');await sleep(150);check('incident cooldown prevents second burst',await t.ev('ins().includes("Incidencias vídeo: 1")'));
await t.nav('https://epictvparaiphone.top/iphone/');await sleep(450);let session=await t.ev('__epicTV004.snapshot("session").find(x=>x.startsWith("Sesión anterior detalle"))');check('prior session stores scalar version and incident evidence',session.includes("0.0.16")&&session.includes("incidencias 1")&&session.includes("muestras breves 3"),session);
await t.ev('evt(mainVid,"playing");evt(mainVid,"waiting");mainVid.testPaused=true;evt(mainVid,"pause")');await sleep(3350);r=await t.ev('ins()');check('pause cancels short sampler',r.includes("muestras breves 0")&&r.includes("transición"),r);
check('no exceptions',t.errors.length===0,t.errors);
console.log('RESULT',pass,fail);if(fail)process.exitCode=1;
}finally{b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
