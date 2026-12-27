'use strict';const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const candidate=fs.readFileSync(path.join(__dirname,'packed/service/early-script.js'),'utf8'),fixture=`<!doctype html><meta charset=utf-8><style>body{margin:0}.tarjeta{display:inline-block;margin:15px;width:180px;height:80px;background:#ddd}video{width:60px;height:60px}</style><video tabindex="0" id="preview"></video><div class="tarjeta" id="a">A</div><div class="tarjeta" id="b">B</div><script>window.count=0;a.onclick=function(){count++};b.onclick=function(){count+=10};document.addEventListener('keydown',function(e){e.stopPropagation()});document.addEventListener('keyup',function(e){e.stopPropagation()});</script>`;
let n=0;function check(name,ok){if(!ok)throw Error(name);console.log('PASS',name);n++;}
(async()=>{let br=new Browser('input-lifecycle-'+Date.now(),'--harmony-nullish --harmony-optional-chaining');try{let t=await br.tab({source:candidate,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(450);
const p=await t.ev('({x:a.getBoundingClientRect().left+50,y:a.getBoundingClientRect().top+30})');
async function key(type,key,code){await t.cmd('Input.dispatchKeyEvent',{type,key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});}
async function point(){await t.cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x,y:p.y});await t.ev('preview.focus()');}
await point();await key('keyDown','Enter',13);await sleep(1800);check('missing keyup does not invent an OK click',await t.ev('count===0'));await key('keyUp','Enter',13);await sleep(90);check('late keyup after timeout does not click',await t.ev('count===0'));
await key('keyDown','Enter',13);await key('keyUp','Enter',13);await sleep(120);check('normal paired OK works after timeout',await t.ev('count===1'));
await point();await key('keyDown','Enter',13);await t.ev("window.dispatchEvent(new Event('blur'))");await key('keyUp','Enter',13);await sleep(120);check('blur cancels pending OK',await t.ev('count===1'));
await point();await key('keyDown','ArrowRight',39);await t.ev("window.dispatchEvent(new Event('blur'))");await key('keyUp','ArrowRight',39);await sleep(120);check('blur cancels a queued direction action',await t.ev('document.activeElement===preview'));
await point();await key('keyDown','Enter',13);await key('keyUp','Enter',13);await sleep(120);check('after blur normal OK works once',await t.ev('count===2'));
check('raw release count present independently',await t.ev("__epicTV004.snapshot().some(x=>x.startsWith('Entrada real: teclas')&&x.includes('al soltar '))"));
check('no exception in remote lifecycle',!t.errors.length);console.log('TOTAL',n,'PASS 0 FAIL');
}finally{br.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
