'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms)),assert=require('assert');
const source=fs.readFileSync(path.join(__dirname,'packed/service/early-script.js'),'utf8');
const prep=`window.wheelHandlers=[];(function(){var orig=window.addEventListener;window.addEventListener=function(n,fn,opt){if(n==='wheel')wheelHandlers.push(fn);return orig.call(this,n,fn,opt)}})();`;
const fixture=`<!doctype html><meta charset=utf-8><style>body{display:flex;gap:15px;margin:0}.scroll{height:150px;width:180px;overflow:auto}.inner{height:1000px}input{height:50px}</style>${Array.from({length:6},(_,i)=>'<div id="s'+i+'" class="scroll"><div class="inner"></div></div>').join('')}<input id="field"><script>
window.simWheel=function(i,d,c){var target=document.querySelector('#s'+i+' .inner'),e={type:'wheel',isTrusted:true,target:target,deltaX:0,deltaY:d,deltaMode:0,clientX:i*195+10,clientY:20,defaultPrevented:false};wheelHandlers[0](e);if(c)e.defaultPrevented=true};
window.tops=function(){return Array.from(document.querySelectorAll('.scroll'),x=>x.scrollTop)};
window.reset=function(){Array.from(document.querySelectorAll('.scroll'),x=>x.scrollTop=0)};
</script>`;

(async()=>{let b=new Browser('wheel-edge-'+Date.now(),'--harmony-nullish --harmony-optional-chaining');try{let t=await b.tab({source:prep+source,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(450);
await t.ev("var modal=document.createElement('div');modal.id='auditModal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.style.cssText='display:none;position:fixed;inset:0;z-index:500;background:white';modal.innerHTML='<button id=closeAudit>Close</button><input id=auditField>';document.body.appendChild(modal)");
const cases=[
 ['baseline fallback','reset();modal.style.display="none";simWheel(0,100)',100],
 ['modal opens before pending fallback without moving focus','reset();modal.style.display="none";simWheel(0,100);modal.style.display="block"',0],
 ['modal opens before fallback with form focus','reset();modal.style.display="none";simWheel(0,100);modal.style.display="block";auditField.focus()',0],
 ['target disappears before pending fallback','auditField.blur();modal.style.display="none";reset();simWheel(0,100);s0.style.visibility="hidden"',0]
];
for(const [name,code,wanted] of cases){await t.ev(code);await sleep(160);let got=(await t.ev('tops()'))[0];if(got!==wanted)process.exitCode=1;console.log(got===wanted?'PASS':'FAIL',name,'expected',wanted,'got',got)}
console.log('JS ERRORS',t.errors.length);
}finally{b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
