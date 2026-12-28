'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const source=fs.readFileSync(path.join(__dirname,'packed/service/early-script.js'),'utf8');
const fixture=`<!doctype html><meta charset=utf-8><style>body{margin:0}#big{position:absolute;top:0;left:0;width:1500px;height:800px}#small{position:absolute;top:0;left:0;width:800px;height:450px}video{width:100%;height:auto;display:block}#big video{width:1500px;height:800px}#small video{width:800px;height:450px}</style><div id="big"><video id="vbig"></video></div><div id="small"><video id="vsmall"></video></div><script>
function fake(v,w,h){Object.defineProperties(v,{paused:{get:function(){return false}},ended:{get:function(){return false}},videoWidth:{get:function(){return w}},videoHeight:{get:function(){return h}},readyState:{get:function(){return 4}},currentTime:{get:function(){return 20}},networkState:{get:function(){return 2}}});}
fake(vbig,1920,1080);fake(vsmall,1280,720);
function report(){var v=__epicTV004.diagnosticVideo();return {id:v&&v.id,video:__epicTV004.snapshot().find(x=>x.startsWith('Multimedia:'))};}
</script>`;
(async()=>{let b=new Browser('diag-edge-'+Date.now(),'--harmony-nullish --harmony-optional-chaining');try{let t=await b.tab({source,fixture});await t.cmd('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(400);
const cases=[
 ['both visible',null,'vbig'],
 ['larger hidden by parent opacity','big.style.opacity="0"','vsmall'],
 ['larger hidden by inherited visibility','big.style.opacity="1";big.style.visibility="hidden"','vsmall'],
 ['larger clipped completely by parent','big.style.visibility="visible";big.style.overflow="hidden";big.style.height="0px"','vsmall'],
 ['neither visible','big.style.opacity="0";small.style.opacity="0"',null]
];
for(let [n,c,w] of cases){if(c)await t.ev(c);await sleep(150);let r=await t.ev('report()');if(r.id!==w)process.exitCode=1;console.log(r.id===w?'PASS':'FAIL',n,JSON.stringify(r),'expected visible',w)}
await t.ev('big.style.display="none";small.style.opacity="1";small.style.top="1600px";document.body.style.height="2300px";window.scrollTo(0,0)');
await sleep(150);
let before=await t.ev('({visible:__epicTV004.diagnosticVideo(),candidate:__epicTV004.centerVideo()&&__epicTV004.centerVideo().id,y:window.scrollY})');
await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'F4',windowsVirtualKeyCode:405,nativeVirtualKeyCode:405});
await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'F4',windowsVirtualKeyCode:405,nativeVirtualKeyCode:405});
await sleep(200);
let after=await t.ev('({visible:__epicTV004.diagnosticVideo()&&__epicTV004.diagnosticVideo().id,y:window.scrollY})');
let ok=before.visible===null&&before.candidate==='vsmall'&&after.y>0&&after.visible==='vsmall';
console.log(ok?'PASS':'FAIL','yellow centers visible-capable offscreen player',JSON.stringify({before,after}));if(!ok)process.exitCode=1;
console.log('JS ERRORS',t.errors.length);
}finally{b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
