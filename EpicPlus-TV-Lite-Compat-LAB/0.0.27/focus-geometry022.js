'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),{Browser}=require('../lite-compat-lab/harness'),{fixture,flags}=require('./fixture-base'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(ver) {
 const b=new Browser('focus-geometry-'+ver+'-'+Date.now(),flags);
 try {
 const source=fs.readFileSync(path.join(__dirname,ver==='original'?'../tv027r2/tmp/both.js':'tmp/both.js'),'utf8'), t=await b.tab({source,fixture});
 await t.nav('https://epictvparaiphone.top/iphone/');
 await sleep(600);
 await t.ev("go('pelis');for(let i=0;i<1300;i++)gridPelis.appendChild(make(1000+i))");
 await sleep(900);
 const results=[];
 for(const [w,h] of [[1280,720],[1920,1080],[3840,2160]]){
 await t.cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await sleep(550);
 for(const variant of ['normal','irregular']){
 await t.ev(`Array.from(gridPelis.children).forEach((e,i)=>{e.hidden=false;e.disabled=false;e.style.cssText='';if('${variant}'==='irregular'){if(i%17===2)e.hidden=true;if(i%11===5)e.disabled=true;if(i%13===7)e.style.transform='translate(11px,-23px)';if(i%19===9)e.style.gridColumn='span 2';}})`);
 await sleep(700);
 const bc=await t.ev(`(()=>{let all=gridPelis.children,range=document.createRange(),bad=0;for(let i=0;i+15<all.length;i+=16){range.setStartBefore(all[i]);range.setEndAfter(all[i+15]);let r=range.getBoundingClientRect();for(let j=i;j<i+16;j++){let v=all[j].getBoundingClientRect();if(v.width>1&&v.height>1&&(v.left<r.left-1||v.right>r.right+1||v.top<r.top-1||v.bottom>r.bottom+1))bad++;}}return bad})()`);
 assert.equal(bc,0,'range excludes card border box');
 for(const [index,code] of [[0,37],[0,38],[0,40],[1,37],[8,39],[35,38],[83,37],[201,39],[349,37],[787,37],[1279,40],[1312,39]]){
 const initial=await t.ev(`(()=>{let e=gridPelis.children[${index}];if(e.hidden||e.disabled)return null; e.focus();e.scrollIntoView({block:'center',inline:'nearest'});return e.dataset.index})()`);if(initial===null)continue;await sleep(110);
 const key=({37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown'})[code];
 for(const type of ['keyDown','keyUp'])await t.cmd('Input.dispatchKeyEvent',{type,key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});
 await sleep(125);
 const dest=await t.ev("({target:document.activeElement.dataset.index||document.activeElement.dataset.ir||document.activeElement.tagName, parent:document.activeElement.parentElement.id})");
 results.push({w,variant,index,code,initial,dest});
 }
 }
 }
 assert(!t.errors.length,JSON.stringify(t.errors));
 return results;
 }finally{b.close()}
}
(async()=>{let a=await run('original'),b=await run('revision');let d=a.filter((x,i)=>JSON.stringify(x)!==JSON.stringify(b[i]));console.log('RESULT',JSON.stringify({tests:a.length,matches:a.length-d.length,differences:d.map(x=>({old:x,new:b[a.indexOf(x)]}))}));assert.deepStrictEqual(b,a);})().catch(e=>{console.error(e);process.exitCode=1;});
