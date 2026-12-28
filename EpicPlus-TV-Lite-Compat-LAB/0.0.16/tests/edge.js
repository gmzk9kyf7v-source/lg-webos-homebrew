'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let source=fs.readFileSync(process.env.AUDIT_SOURCE||path.join(__dirname,'../tv016/packed/service/early-script.js'),'utf8');
const fixture=`<!doctype html><html class="tele"><meta charset=utf-8><style>body{margin:0} [hidden]{display:none!important}.pn-carril{display:flex;gap:12px;overflow-x:auto}.pn-carta{width:128px;flex:none}.pn-cover{width:120px;height:180px}.canal-logo{width:120px;aspect-ratio:2/1}#peli-pantalla{position:fixed;inset:0;left:0;top:0;width:100vw;height:100vh;z-index:90;background:#222}#peli-pantalla video{width:100%;height:100%}.rep-capa{position:absolute;top:0;left:0;right:0;bottom:0}.rep:not(.ver) .rep-capa{display:none}#preview{width:320px;height:180px;position:absolute;top:0;left:0}#barra-tele{position:fixed;bottom:0;display:flex;width:80%}</style>
<section id="vista-pelis"><video id="preview"></video><div id="rows"><div class="pn-carril"><button class="pn-carta" id="card1">One</button><button class="pn-carta" id="card2">Two</button></div></div></section><nav id="barra-tele"><button id="nav" class="bt">Menu</button></nav>
<script>
window.exitCalls=0;window.close=()=>exitCalls++;
window.fake=(v,paused,w,h)=>{v.testPaused=paused;Object.defineProperties(v,{paused:{get:()=>v.testPaused,configurable:true},ended:{get:()=>false,configurable:true},videoWidth:{get:()=>w,configurable:true},videoHeight:{get:()=>h,configurable:true},readyState:{get:()=>4,configurable:true}})};
window.openPlayer=()=>{let p=document.createElement('div');p.id='peli-pantalla';p.className='rep ver';p.innerHTML='<video id="mainVid"></video><div class="rep-capa"><button class="rep-atras" id="backBtn">Back</button><button id="pauseBtn">Pause</button></div>';document.body.appendChild(p);fake(mainVid,false,1920,1080);backBtn.onclick=()=>p.remove();mainVid.dispatchEvent(new Event('playing'));};
window.mode=()=>__epicTV004.snapshot().find(x=>x.startsWith('Modo:'));
window.reads=()=>Number(__epicTV004.snapshot().find(x=>x.startsWith('Carga de adaptación:')).match(/lecturas (\\d+)/)[1]);
window.diagId=()=>{let v=__epicTV004.diagnosticVideo();return v&&v.id};
window.addCards=()=>{for(let i=0;i<200;i++){let d=document.createElement('div');d.className='canal-logo';rows.appendChild(d)}};
window.storageWrites=0;let orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).startsWith('__epic_own_diag_'))storageWrites++;return orig.apply(this,arguments)};
</script></html>`;
let found=0,passed=0;
function check(name,good,detail){console.log(good?'OK':'DEFECT',name,JSON.stringify(detail));if(!good)found++;else passed++;}
async function down(t,k,code,rep=false){await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:k,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code,autoRepeat:rep});}
async function up(t,k,code){await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key:k,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});}
async function press(t,k,code){await down(t,k,code);await up(t,k,code);await sleep(100)}
(async()=>{let b=new Browser('audit015-edges-'+Date.now(),'--harmony-nullish --harmony-optional-chaining');try{let t=await b.tab({source,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(500);
await t.ev('openPlayer()');await sleep(220);let a=await t.ev('({mode:mode(),diag:diagId(),reads:reads()})');check('initial CSS fullscreen',a.mode.includes('tipo CSS')&&a.diag==='mainVid',a);
await t.ev('fake(preview,false,320,180);preview.dispatchEvent(new Event("playing"))');await sleep(250);let b1=await t.ev('({mode:mode(),diag:diagId(),reads:reads()})');check('background preview event preserves main player scope',b1.mode.includes('tipo CSS'),b1);
await t.ev('addCards()');await sleep(500);let c=await t.ev('({mode:mode(),reads:reads()})');check('background mutations do not trigger geometry during main playback',c.reads===b1.reads,{before:b1.reads,after:c.reads,mode:c.mode});
await t.ev('mainVid.testPaused=true;mainVid.dispatchEvent(new Event("pause"))');await sleep(200);let d=await t.ev('({mode:mode(),diag:diagId()})');check('paused main remains selected instead of playing preview',d.diag==='mainVid',d);
check('paused main preserves CSS player scope',d.mode.includes('tipo CSS'),d);
await t.ev('document.getElementById("peli-pantalla").classList.remove("ver");card1.focus({preventScroll:true})');await press(t,'ArrowRight',39);
let focus=await t.ev('document.activeElement.id');check('background focus cannot be moved while player covers screen',focus!=='card2',focus);
await t.ev('document.getElementById("peli-pantalla").remove();preview.testPaused=true;preview.dispatchEvent(new Event("pause"))');await sleep(150);
await down(t,'GoBack',461);await sleep(400);await down(t,'GoBack',461,false);await sleep(150);let ex=await t.ev('({ex:exitCalls,notice:!!document.querySelector("[data-epic-exit-notice]")})');check('unflagged held Back does not confirm exit without release',ex.ex===0&&ex.notice,ex);await up(t,'GoBack',461);
await sleep(400);await press(t,'F2',406);let menu=await t.ev('!!document.querySelector("[data-epic-compat-report]")');check('blue opens menu',menu,menu);
if(menu){await press(t,'ArrowDown',40);await press(t,'Enter',13);let w=await t.ev('({writes:storageWrites,page:document.querySelector("[data-epic-compat-report]").dataset.diagPage})');check('playback report avoids unrelated storage write tests',w.writes===0,w);await press(t,'GoBack',461);await press(t,'GoBack',461)}
await down(t,'F2',406);await sleep(400);await down(t,'F2',406,false);await sleep(150);let m=await t.ev('!!document.querySelector("[data-epic-compat-report]")');check('held Blue without keyup does not toggle menu twice',m,m);await up(t,'F2',406);
console.log('RESULT',JSON.stringify({passed,defects:found,jsErrors:t.errors}));
}finally{b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
