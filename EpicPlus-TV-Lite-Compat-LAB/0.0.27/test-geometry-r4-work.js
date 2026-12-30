'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),{Browser}=require('../lite-compat-lab/harness'),{fixture,flags}=require('./fixture-base');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const prep=`(()=>{let on=false,c={};function inc(k){if(on)c[k]=(c[k]||0)+1}for(const [proto,key,label] of [[Element.prototype,'getBoundingClientRect','rect'],[Range.prototype,'getBoundingClientRect','range'],[Element.prototype,'closest','closest'],[Element.prototype,'querySelectorAll','queryElement'],[Document.prototype,'querySelectorAll','queryDocument'],[Document.prototype,'elementFromPoint','hit']]){let original=proto[key];proto[key]=function(){inc(label);return original.apply(this,arguments)}}let css=window.getComputedStyle;window.getComputedStyle=function(){inc('css');return css.apply(this,arguments)};window.__countStart=()=>{c={};on=true};window.__countEnd=()=>{on=false;return c};})();`;
async function run(rev){const dir=rev==='R3'?'../tv027r3':'./',base=fs.readFileSync(path.resolve(__dirname,dir,'packed/service/buffer-script.js'),'utf8')+'\n'+fs.readFileSync(path.resolve(__dirname,dir,'packed/service/early-script.js'),'utf8');const b=new Browser('r4-work-'+rev+'-'+Date.now(),flags);try{
 const t=await b.tab({source:prep+base,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(600);await t.cmd('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});await t.cmd('Emulation.setCPUThrottlingRate',{rate:4});
 await t.ev("go('pelis');for(let i=0;i<220;i++)gridPelis.appendChild(make(2000+i));");await sleep(1200);
 const samples=[];
 for(let trial=0;trial<3;trial++){
  const before=await t.ev('__epicTV004.snapshot().find(x=>x.startsWith("Carga de adaptación:"))');
  const n=await t.ev(`__countStart();(()=>{let nodes=gridPelis.querySelectorAll('.pn-n');for(let i=0;i<1200;i++){let e=nodes[i%nodes.length];e.textContent='Etiqueta '+${trial}+' '+i;}return nodes.length})()`);await sleep(500);
  const counts=await t.ev('__countEnd()'),after=await t.ev('__epicTV004.snapshot().find(x=>x.startsWith("Carga de adaptación:"))');
  const bad=await t.ev(`Array.from(gridPelis.querySelectorAll('.pn-cover')).filter(x=>{let r=x.getBoundingClientRect();return r.width<1||r.height<1||Math.abs(r.width/r.height-2/3)>.08}).length`);assert.equal(bad,0);
  samples.push({n,counts,before,after,bad});
 }
 const focus=[];for(const [sel,key,code] of [['#gridPelis button','ArrowLeft',37],['#gridPelis button','ArrowDown',40],['#pelisTodas button','ArrowUp',38],['#barra-tele [data-ir=pelis]','ArrowUp',38]]){
  for(let i=0;i<3;i++){await t.ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:'nearest'});document.querySelector(${JSON.stringify(sel)}).focus({preventScroll:true})`);await sleep(200);await t.ev('__countStart()');await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});await sleep(200);focus.push({sel,key,counts:await t.ev('__countEnd()'),target:await t.ev('document.activeElement.dataset.index||document.activeElement.dataset.ir||document.activeElement.tagName')});}
 }
 assert.deepEqual(t.errors,[]);return {rev,samples,focus,errors:t.errors};
 }finally{b.close();}}
(async()=>{const r3=await run('R3'),r4=await run('R4');console.log(JSON.stringify(r3));console.log(JSON.stringify(r4));assert.deepEqual(r4.focus.map(x=>x.target),r3.focus.map(x=>x.target),'all focus destinations unchanged');assert(r4.samples.every(x=>x.before===x.after),'text-only bursts should not trigger geometry adaptation');assert(r4.focus[0].counts.rect<r3.focus[0].counts.rect/2,'large-grid fallback needs fewer rectangle reads');console.log('PASS geometry work comparison');})().catch(e=>{console.error(e);process.exitCode=1;});
