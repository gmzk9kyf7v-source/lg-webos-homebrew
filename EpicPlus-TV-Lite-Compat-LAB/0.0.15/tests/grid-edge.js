'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const source=fs.readFileSync(path.join(__dirname,'packed/service/early-script.js'),'utf8');
const fixture='<!doctype html><meta charset=utf-8><style>body{margin:0}.rejilla-canales{display:grid;grid-template-columns:repeat(4,100px);gap:10px;width:440px}.canal-ficha{height:60px}</style><section id="vista-canales"><div class="rejilla-canales" id="grid">'+Array.from({length:24},(_,i)=>'<button class="canal-ficha" id="card'+i+'">'+i+'</button>').join('')+'</div></section>';
(async()=>{let b=new Browser('grid-edge-'+Date.now(),'--harmony-nullish --harmony-optional-chaining');try{let t=await b.tab({source,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(450);
async function arrow(key,code){await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});await sleep(120)}
async function check(n,id){let got=await t.ev('document.activeElement.id');assert.strictEqual(got,id,n);console.log('PASS',n,got)}
await t.ev('card4.focus()');await arrow('ArrowRight',39);await check('initial right','card5');
await t.ev("var added=document.createElement('button');added.className='canal-ficha';added.id='new';grid.insertBefore(added,grid.firstChild)");await arrow('ArrowRight',39);await check('insertion invalidates cached index','card6');
await t.ev('added.remove()');await arrow('ArrowDown',40);await check('removal invalidates cached index','card10');
await t.ev('grid.insertBefore(card10,card4);card10.focus({preventScroll:true})');await arrow('ArrowRight',39);await check('reparent within grid invalidates index','card4');
assert(!t.errors.length);console.log('TOTAL 4 PASS 0 FAIL');
}finally{b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
