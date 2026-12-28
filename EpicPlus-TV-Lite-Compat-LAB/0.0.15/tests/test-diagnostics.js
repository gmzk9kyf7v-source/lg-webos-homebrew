'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const name=process.env.RUN_NAME||'published';
const src=fs.readFileSync(process.env.TEST_SCRIPT||path.resolve(__dirname,'packed/service/early-script.js'),'utf8');
const prep=`window.__auditMemory={usedJSHeapSize:10000000,totalJSHeapSize:10000000,jsHeapSizeLimit:1000000000};
Object.defineProperty(performance,'memory',{configurable:true,get:function(){return __auditMemory}});
(function(){var real=window.setTimeout;window.setTimeout=function(fn,ms){return real.apply(this,[fn,ms===60000?400:ms].concat(Array.prototype.slice.call(arguments,2)))}})();`;
const fixture=`<!doctype html><meta charset=utf-8><style>body{margin:0}#p{position:absolute;left:-600px;top:-200px;width:320px;height:180px}#main{position:absolute;top:10px;left:10px;width:1400px;height:788px}#main video{width:100%;height:100%}</style><video id="p"></video><section id="main"><video id="m"></video></section><script>
var mode='full',active=true,mainPaused=false;var v0=document.getElementById('p'),v1=document.getElementById('m'),r=document.getElementById('main');
function fake(v,w,h,frames){Object.defineProperties(v,{paused:{get:function(){return v===v1?mainPaused:false}},ended:{get:function(){return false}},videoWidth:{get:function(){return w}},videoHeight:{get:function(){return h}},readyState:{get:function(){return 4}},networkState:{get:function(){return 2}},currentTime:{get:function(){return performance.now()/1000}},buffered:{get:function(){return {length:1,start:function(){return 0},end:function(){return 60}}}},getVideoPlaybackQuality:{value:function(){return {totalVideoFrames:frames+Math.floor(performance.now()/40),droppedVideoFrames:0}}}});}
fake(v0,320,180,100);fake(v1,1920,1080,1000);Object.defineProperty(document,'fullscreenElement',{configurable:true,get:function(){return mode==='full'?r:null}});
window.report=function(){var a=__epicTV004.snapshot();return {heap:a.find(x=>x.startsWith('Observación pasiva:')),video:a.find(x=>x.startsWith('Multimedia:')),last:a.find(x=>x.startsWith('Último vídeo:')),mode:a.find(x=>x.startsWith('Modo:'))}}
</script>`;
(async()=>{let b=new Browser('ref-diag-'+name+'-'+Date.now(),'--harmony-nullish --harmony-optional-chaining');try{let t=await b.tab({source:prep+src,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(950);let rows=[];
async function take(label,code,check){if(code)await t.ev(code);await sleep(650);let r=await t.ev('report()');let pass=check(r);rows.push({label,pass,...r});console.log(pass?'PASS':'FAIL',label,JSON.stringify(r))}
await take('placeholder memory must be unknown',null,r=>r.heap.includes('actual/pico N/D'));
await take('fullscreen main video selected',null,r=>r.video.includes('1920×1080')&&r.last.includes('1920×1080'));
await take('ordinary visible main selected',"mode='none';document.dispatchEvent(new Event('fullscreenchange'))",r=>r.video.includes('1920×1080')&&r.last.includes('1920×1080'));
await take('plausible measured heap', '__auditMemory={usedJSHeapSize:23068672,totalJSHeapSize:33554432,jsHeapSizeLimit:1073741824}',r=>r.heap.includes('22/22 MiB'));
await take('invalid heap inconsistent with total','__auditMemory={usedJSHeapSize:999999999,totalJSHeapSize:33554432,jsHeapSizeLimit:1073741824}',r=>r.heap.includes('actual/pico N/D'));
await take('paused fullscreen must not sample preview',"mode='full';mainPaused=true;v1.dispatchEvent(new Event('pause'));document.dispatchEvent(new Event('fullscreenchange'))",r=>r.video.includes('1920×1080')&&r.video.includes('pausa')&&!r.last.includes('320×180'));
await t.ev("mainPaused=false;mode='full';document.dispatchEvent(new Event('fullscreenchange'));document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:406,bubbles:true}))");
await t.ev("document.querySelector('[data-diag-index=\"0\"]').click()");
const header=await t.ev("document.querySelector('[data-epic-compat-report]').textContent.split('\\n').find(x=>x.startsWith('Vídeo en marcha:'))");
const headerPass=!!header&&header.includes('1920 × 1080');
rows.push({label:'overlay selects same main video',pass:headerPass,header});console.log(headerPass?'PASS':'FAIL','overlay selects same main video',header);
console.log('JS ERRORS',t.errors.length);fs.writeFileSync(path.join(__dirname,'logs',name+'.json'),JSON.stringify({rows,errors:t.errors},null,2));if(rows.some(r=>!r.pass)||t.errors.length)process.exitCode=1;}finally{b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
