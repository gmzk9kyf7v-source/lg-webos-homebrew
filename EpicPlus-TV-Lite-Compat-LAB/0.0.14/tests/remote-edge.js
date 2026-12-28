'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const base=path.join(__dirname,'../tv014-final/extract/usr/palm/services/com.local.epicplus.tv.lite.compatservice.bridge/early-script.js'),flags='--harmony-nullish --harmony-optional-chaining';
const source=fs.readFileSync(process.env.TEST_SCRIPT||base,'utf8');
let fixture='<!doctype html><meta charset=utf-8><html class="tele"><style>body{margin:0}.pn-carril{display:flex;overflow-x:auto;gap:12px;padding:8px}.pn-carta{width:120px;height:110px;flex:none}#bar{position:fixed;bottom:0} [hidden]{display:none!important}.velo{position:fixed;inset:0;background:#111;color:#fff;z-index:9999}</style><main><section id="vista-inicio"><div class="pn-carril" id="row">'+Array.from({length:90},(_,i)=>'<button data-index="'+i+'" class="pn-carta" id="item'+i+'">'+i+'</button>').join('')+'</div><input id="field"><video controls id="player"></video></section><section id="vista-buscar" hidden><button id="outside">Outside</button></section></main><nav id="barra-tele"><button class="bt on" data-ir="inicio">Inicio</button><button class="bt" data-ir="buscar">Buscar</button></nav><div class="velo centro bloqueo" id="dialog" hidden><form><input id="secret"><button id="approve" type="button">Aceptar</button></form></div><script>window.trace=[];window.hits=[];window.mode="none";window.nativeCount=0;function mark(k,e){trace.push({k:k,key:e&&e.key,code:e&&e.keyCode,repeat:e&&e.repeat,time:performance.now(),focus:document.activeElement.id,scroll:row.scrollLeft})}window.addEventListener("keydown",e=>mark("down",e),true);window.addEventListener("keyup",e=>mark("up",e),true);document.addEventListener("focusin",e=>mark("focus",e));document.addEventListener("click",e=>{hits.push(e.target.id);mark("click",e)});document.addEventListener("keydown",e=>{if(e.keyCode<37||e.keyCode>40)return;if(mode==="prevent"){e.preventDefault();return}if(mode==="native"){e.preventDefault();let x=+document.activeElement.dataset.index;if(Number.isFinite(x)){document.querySelector("#item"+(x+(e.keyCode===39?1:-1))).focus();nativeCount++}}if(mode==="stall"){let t=performance.now()+75;while(performance.now()<t){}}});window.go=function(n){document.querySelector("#item"+n).focus({preventScroll:true});row.children[n].scrollIntoView({block:"nearest",inline:"center"});trace=[];hits=[];nativeCount=0};window.index=()=>Number(document.activeElement.dataset.index);window.report=()=>({index:index(),focus:document.activeElement.id,trace,hits,nativeCount,counters:__epicTV004.snapshot().slice(3,5)})</script>';
fixture=fixture.replace("</script>",`;document.addEventListener("keydown",function(e){if(e.keyCode===13&&(mode==="nativeOK"||mode==="cancelOK")){window.nativeOK=(window.nativeOK||0)+1;e.preventDefault();}});document.addEventListener("keyup",function(e){if(e.keyCode===13&&mode==="cancelRelease"){window.nativeOK=(window.nativeOK||0)+1;e.preventDefault();}});</script>`);
const keymap={R:['ArrowRight',39],L:['ArrowLeft',37],U:['ArrowUp',38],D:['ArrowDown',40],OK:['Enter',13]};
async function down(t,k,repeat=false){let [key,code]=keymap[k];await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code,autoRepeat:repeat})}
async function up(t,k){let [key,code]=keymap[k];await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code})}
async function pulse(t,k){await down(t,k);await up(t,k)}
async function next(t,seq,gap){for(let j=0;j<seq.length;j++){let at=Date.now();await pulse(t,seq[j]);if(j+1<seq.length&&Date.now()-at<gap)await sleep(gap-Date.now()+at)}await sleep(300)}

(async()=>{let b=new Browser('final-remote-'+Date.now(),flags);let rows=[];try{
 const t=await b.tab({source,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(450);
 await t.cmd('Emulation.setCPUThrottlingRate',{rate:Number(process.env.THROTTLE||1)});
 const scenarios=[
  {name:'ordinary rapid arrow and OK', mode:'none',expectedIndex:31,expectedHits:['item31'],seq:['R','OK']},
  {name:'native handled arrow then rapid OK',mode:'native',expectedIndex:31,expectedHits:['item31'],seq:['R','OK']},
  {name:'cancelled arrow then rapid OK',mode:'prevent',expectedIndex:30,expectedHits:['item30'],seq:['R','OK']},
  {name:'page handles OK on keydown after arrow',mode:'nativeOK',expectedIndex:31,expectedHits:[],expectedNativeOK:1,seq:['R','OK']},
  {name:'page cancels OK on keyup after arrow',mode:'cancelRelease',expectedIndex:31,expectedHits:[],expectedNativeOK:1,seq:['R','OK']},
  {name:'rapid arrow OK then another arrow without navigation',mode:'none',expectedIndex:32,expectedHits:['item31'],seq:['R','OK','R']},
  {name:'native handled arrow then delayed OK',mode:'native',expectedIndex:31,expectedHits:['item31'],seq:['R','OK'],delay:100},
  {name:'cancelled arrow then delayed OK',mode:'prevent',expectedIndex:30,expectedHits:['item30'],seq:['R','OK'],delay:100},
  {name:'ordinary rapid left and OK',mode:'none',expectedIndex:29,expectedHits:['item29'],seq:['L','OK']}
 ];
 for (const sc of scenarios){
   for(let round=0;round<4;round++){
     await t.ev("window.dispatchEvent(new Event('blur'));mode="+JSON.stringify(sc.mode)+";nativeOK=0;go(30)");
     await sleep(100);
     for(const [idx,k] of sc.seq.entries()){await pulse(t,k);if(idx===0&&sc.delay)await sleep(sc.delay);}
     await sleep(180);let result=await t.ev('Object.assign(report(),{nativeOK:window.nativeOK||0})');
     let pass=result.index===sc.expectedIndex&&JSON.stringify(result.hits)===JSON.stringify(sc.expectedHits)&&(sc.expectedNativeOK===undefined||result.nativeOK===sc.expectedNativeOK);
     rows.push({name:sc.name,round,pass,expectedIndex:sc.expectedIndex,expectedHits:sc.expectedHits,expectedNativeOK:sc.expectedNativeOK,index:result.index,hits:result.hits,nativeOK:result.nativeOK,trace:result.trace});
   }
   let rr=rows.filter(x=>x.name===sc.name);
   console.log(sc.name,rr.filter(x=>x.pass).length+'/4',JSON.stringify(rr.map(x=>({index:x.index,hits:x.hits,nativeOK:x.nativeOK}))));
 }
 console.log('TOTAL',rows.filter(x=>x.pass).length,'PASS',rows.filter(x=>!x.pass).length,'FAIL','JS ERRORS',t.errors.length);
 fs.writeFileSync(path.join(__dirname,'logs','remote-edge-'+(process.env.ENGINE||'79')+'-'+(process.env.THROTTLE||1)+'.json'),JSON.stringify({rows,errors:t.errors},null,2));if(rows.some(r=>!r.pass)||t.errors.length)process.exitCode=1;
}finally{b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
