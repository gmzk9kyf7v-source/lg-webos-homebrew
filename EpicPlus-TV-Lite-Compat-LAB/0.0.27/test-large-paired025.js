'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),{Browser}=require('../lite-compat-lab/harness'),{fixture,flags}=require('./fixture-base');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const source=fs.readFileSync(process.env.TEST_SCRIPT||path.join(__dirname,'packed/service/early-script.js'),'utf8');
let pass=0;function check(msg,v){assert(v,msg);console.log('PASS',msg);pass++}
(async()=>{const b=new Browser('large012-'+Date.now(),flags);try{
 const t=await b.tab({source,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(250);for(let n=0;n<20&&!await t.ev('typeof go==="function"&&!!window.__epicTV004');n++)await sleep(100);assert(await t.ev('typeof go==="function"&&!!window.__epicTV004'),'fixture boot ready');
 await t.cmd('Emulation.setCPUThrottlingRate',{rate:2});
 const started=Date.now();await t.ev("go('pelis');var grid=document.querySelector('#gridPelis');for(var i=0;i<1300;i++){var n=make(2000+i);grid.appendChild(n)}");await sleep(800);
 const metrics=()=>t.ev(`(()=>{let s=Array.from(document.querySelectorAll('main>section')).find(x=>!x.hidden),cards=Array.from(s.querySelectorAll('.pn-cover,.canal-logo,.tt-img')),bad=cards.filter(x=>{let r=x.getBoundingClientRect();return r.width<1||r.height<1||Math.abs(r.width/r.height-(x.classList.contains('pn-cover')?2/3:x.classList.contains('canal-logo')?2:228/118))>.08}).length,d=__epicTV004.snapshot(),p=d.find(x=>x.startsWith('Presupuesto geométrico: '));return {count:cards.length,bad,budget:+p.match(/\\d+(?=\\/600)/)[0],diag:p,active:s.id,scroll:scrollY}})()`);
 let m=await metrics();console.log('INITIAL after 800ms',m);while(m.bad>0&&Date.now()-started<2500){await sleep(100);m=await metrics();}console.log('INITIAL settled',Date.now()-started,m);check('over 1300 cards have correct geometry and bounded observed references',m.count>=1300&&m.bad===0&&m.budget<=600);
 await t.ev("grid.children[600].scrollIntoView({block:'center'});document.querySelector('#barra-tele [data-ir=pelis]').focus({preventScroll:true})");await sleep(450);
 await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowUp',windowsVirtualKeyCode:38,nativeVirtualKeyCode:38});
 await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowUp',windowsVirtualKeyCode:38,nativeVirtualKeyCode:38});await sleep(150);
 check('focus from bottom bar reaches visible deep-grid card',await t.ev("!!document.activeElement.closest('#gridPelis')&& +document.activeElement.dataset.index>2300"));
 const start7=Date.now();await t.cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await sleep(800);m=await metrics();console.log('720p after 800ms',m);while(m.bad>0&&Date.now()-start7<2500){await sleep(100);m=await metrics();}console.log('720p settled',Date.now()-start7,m);check('720p resize updates all active card proportions within 2500ms',m.bad===0&&m.budget<=600);
 const start4=Date.now();await t.cmd('Emulation.setDeviceMetricsOverride',{width:3840,height:2160,deviceScaleFactor:1,mobile:false});await sleep(1500);m=await metrics();console.log('4K after 1500ms',m);while(m.bad>0&&Date.now()-start4<2500){await sleep(100);m=await metrics();}console.log('4K final',Date.now()-start4,m);check('4K resize updates all active card proportions within 2500ms',m.bad===0&&m.budget<=600);
 await t.ev("go('buscar')");await sleep(250);m=await metrics();console.log('SEARCH',m);check('search channel geometry no longer starved by movies',m.bad===0&&m.budget<100);
 await t.ev("go('canales')");await sleep(250);m=await metrics();check('channel geometry correct and refs released',m.bad===0&&m.budget<100);
 for(let i=0;i<8;i++){await t.ev("go('pelis')");await sleep(40);await t.ev("go('buscar')");await sleep(40);await t.ev("go('inicio')");await sleep(40)}
 await sleep(350);m=await metrics();check('rapid section switches converge to correct active section',m.active==='vista-inicio'&&m.bad===0&&m.budget<100);
 await t.ev("go('pelis');Array.from(grid.children).filter(x=>+x.dataset.index>=2000).forEach(n=>n.remove())");await sleep(450);m=await metrics();check('removed nodes released, ordinary catalogue recovered',m.count<100&&m.bad===0&&m.budget<100);
 check('no JS exceptions',!t.errors.length);console.log('TOTAL',pass,'PASS');
}finally{b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
