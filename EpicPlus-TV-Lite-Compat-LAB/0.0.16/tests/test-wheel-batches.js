'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms)),assert=require('assert');
const source=fs.readFileSync(path.join(__dirname,'packed/service/early-script.js'),'utf8');
const prep=`window.wheelHandlers=[];(function(){var orig=window.addEventListener;window.addEventListener=function(n,fn,opt){if(n==='wheel')wheelHandlers.push(fn);return orig.call(this,n,fn,opt)}})();`;
const fixture=`<!doctype html><meta charset=utf-8><style>body{display:flex;gap:15px;margin:0}.scroll{height:150px;width:180px;overflow:auto}.inner{height:1000px}input{height:50px}</style>${Array.from({length:6},(_,i)=>'<div id="s'+i+'" class="scroll"><div class="inner"></div></div>').join('')}<input id="field"><script>
window.simWheel=function(i,d,c){var target=document.querySelector('#s'+i+' .inner'),e={type:'wheel',isTrusted:true,target:target,deltaX:0,deltaY:d,deltaMode:0,clientX:i*195+10,clientY:20,defaultPrevented:false};wheelHandlers[0](e);if(c)e.defaultPrevented=true};
window.tops=function(){return Array.from(document.querySelectorAll('.scroll'),x=>x.scrollTop)};
window.reset=function(){Array.from(document.querySelectorAll('.scroll'),x=>x.scrollTop=0)};
</script>`;
(async()=>{let b=new Browser('wheel-batches-'+Date.now(),'--harmony-nullish --harmony-optional-chaining');try{let t=await b.tab({source:prep+source,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(450);
const check=async(n,expected)=>{await sleep(150);let x=await t.ev('tops()');assert.deepStrictEqual(x,expected,n);console.log('PASS',n,JSON.stringify(x))};
await t.ev('simWheel(0,100);simWheel(1,110);simWheel(0,20)');await check('two independent mocked wheel fallbacks',[120,110,0,0,0,0]);
await t.ev('reset();simWheel(0,100);s0.scrollTop=45;simWheel(1,100,true)');await check('native movement and cancelled events respected',[45,0,0,0,0,0]);
await t.ev('reset();for(var i=0;i<6;i++)simWheel(i,50)');await check('at most 4 pending containers',[50,50,50,50,0,0]);
await t.ev('reset();for(var i=0;i<20;i++)simWheel(0,10)');await check('at most 12 pending events per container',[120,0,0,0,0,0]);
await t.ev("reset();simWheel(0,100);simWheel(1,100);document.dispatchEvent(new Event('freeze'))");await check('freeze cancels all batches',[0,0,0,0,0,0]);
await t.ev("document.dispatchEvent(new Event('resume'));simWheel(1,80)");await check('resume accepts fresh wheel work',[0,80,0,0,0,0]);
await t.ev('reset();field.focus();simWheel(0,100)');await check('form focus preserves native handling',[0,0,0,0,0,0]);
assert.strictEqual(t.errors.length,0);console.log('TOTAL 7 PASS, mock fallback only; native wheel covered separately.');}finally{b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
