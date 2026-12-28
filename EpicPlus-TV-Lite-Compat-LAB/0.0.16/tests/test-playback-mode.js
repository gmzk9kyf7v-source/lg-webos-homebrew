'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms)),flags='--harmony-nullish --harmony-optional-chaining';
const clip=fs.readFileSync(path.resolve(__dirname,'../lg-official-lab/video-lab/test.webm')).toString('base64');
const fixture=`<!doctype html><meta charset=utf-8><style>body{margin:0}.canal-logo{width:120px;aspect-ratio:2/1}#player{background:black;width:480px;height:270px}#player video{width:100%;height:100%;object-fit:contain}#player:fullscreen{width:100%;height:100%}.pantalla{width:120px;aspect-ratio:2/1}.pantalla:has(> .poster:not([hidden])){opacity:.5}</style><main id="cards"></main><section id="player"><video id="v" autoplay muted loop playsinline src="data:video/webm;base64,${clip}"></video><div id="inside"></div></section><script>
window.card=function(){var n=document.createElement('div');n.className='canal-logo';n.textContent='fixture';return n;};
for(var i=0;i<120;i++)cards.appendChild(card());
window.rotate=function(){cards.firstElementChild.remove();cards.appendChild(card());};
var fullscreenTarget=player;window.full=function(on){Object.defineProperty(document,'fullscreenElement',{configurable:true,get:function(){return on?fullscreenTarget:null;}});document.dispatchEvent(new Event('fullscreenchange'));};
window.count=function(){var ss=__epicTV004.snapshot(),a=ss.find(x=>x.startsWith('Carga de adaptación:')),m=a.match(/lotes (\\d+) · ratios completos (\\d+) · lecturas (\\d+) · relaciones (\\d+)/),q=v.getVideoPlaybackQuality?v.getVideoPlaybackQuality():{totalVideoFrames:v.webkitDecodedFrameCount};return {runs:+m[1],full:+m[2],reads:+m[3],relations:+m[4],tracked:+ss[0].match(/proporciones (\\d+)/)[1],mode:ss.find(x=>x.startsWith('Modo:'))||null,geometry:cards.lastElementChild.offsetHeight,frames:q.totalVideoFrames,time:v.currentTime,paused:v.paused,src:v.src.slice(0,30),width:v.videoWidth,height:v.videoHeight};};
</script>`;
let passes=0;function check(n,x){if(!x)throw Error(n);console.log('PASS',n);passes++;}
(async()=>{for(const folder of ['tv009','tv016']){let b=new Browser('mode-'+folder+'-'+Date.now(),flags);try{
 const t=await b.tab({source:fs.readFileSync(path.resolve(__dirname,'../'+folder+'/packed/service/early-script.js'),'utf8'),fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(1000);
 let initial=await t.ev('count()');check(folder+' preview geometry and decoded video',initial.geometry===60&&initial.frames>0&&!initial.paused);
 if(folder==='tv016')check('preview not scoped for deferral',initial.mode.includes('reproducción')&&initial.mode.includes('pantalla completa no'));
 await t.ev('full(true)');await sleep(250);let before=await t.ev('count()');
 for(let i=0;i<100;i++){await t.ev('rotate()');await sleep(120);}
 let after=await t.ev('count()');
 console.log('COMPARE',folder,JSON.stringify({reads:after.reads-before.reads,runs:after.runs-before.runs,full:after.full-before.full,tracked:after.tracked,frames:after.frames-before.frames,mode:after.mode}));
 check(folder+' video still advancing unchanged dimensions',after.frames>before.frames&&after.width===before.width&&after.height===before.height&&!after.paused&&after.src===before.src);
 if(folder==='tv016'){
 check('fullscreen ratio-only outside work deferred',after.reads===before.reads&&after.runs===before.runs&&after.mode.includes('pantalla completa sí'));
 check('all outside-player references released while playing',after.tracked===0);
 await t.ev('inside.appendChild(card())');await sleep(250);check('inside player still adapts',await t.ev('inside.lastElementChild.offsetHeight===60'));
 await t.ev("inside.insertAdjacentHTML('beforeend','<div class=pantalla><div class=poster hidden></div></div>')");await sleep(250);await t.ev("inside.querySelector('.poster').hidden=false");await sleep(250);check('selector relationships remain live',await t.ev("getComputedStyle(inside.querySelector('.pantalla')).opacity==='0.5'"));
 await t.ev('full(false)');await sleep(300);check('exit restores all cards',await t.ev("Array.from(cards.children).every(x=>x.offsetHeight===60)&&count().mode.includes('pantalla completa no')"));
 await t.ev('full(true);v.pause()');await sleep(250);check('paused native fullscreen preserves visual player scope',await t.ev("__epicTV004.snapshot().some(x=>x.startsWith('Modo: reproducción')&&x.includes('pantalla completa sí'))"));
 await t.ev('v.play()');await sleep(350);check('resume restores scope',await t.ev("count().mode.includes('pantalla completa sí')"));
 await t.ev('rotate()');await sleep(200);await t.ev("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));full(false);window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));");await sleep(350);check('BFCache recovery refreshes deferred layout',await t.ev("Array.from(cards.children).every(x=>x.offsetHeight===60)&&count().mode.includes('pantalla completa no')"));
 await t.ev('full(true);player.remove()');await sleep(300);check('removed player releases scope',await t.ev("__epicTV004.snapshot().some(x=>x.startsWith('Modo: navegación')&&x.includes('pantalla completa no'))"));
 }
 check(folder+' no JS errors',t.errors.length===0);
 }finally{b.close();}}
 console.log('TOTAL',passes,'PASS 0 FAIL');
})().catch(e=>{console.error(e);process.exitCode=1;});
