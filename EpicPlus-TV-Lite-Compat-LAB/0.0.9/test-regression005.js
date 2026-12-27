'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness');
const portal='https://epictvparaiphone.top/iphone/',flags='--harmony-nullish --harmony-optional-chaining',candidate=fs.readFileSync(path.join(__dirname,'packed/service/early-script.js'),'utf8'),baseline=fs.readFileSync(path.resolve(__dirname,'../tv004/packed/service/early-script.js'),'utf8'),sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
function check(label,ok){console.log(ok?'PASS':'FAIL',label);if(ok)pass++;else fail++;}
const fixture=`<!doctype html><meta charset=utf-8><style>body{margin:0}.scroll{height:170px;width:300px;overflow:auto;background:#ddd}.tall{height:750px}.card{width:230px;height:65px;background:#aab;margin-bottom:12px}.row{display:flex;gap:40px}.pantalla{height:60px;width:140px}video{height:50px;width:130px}#auth{position:absolute;left:650px;top:10px}</style><video id="preview" tabindex="0"></video><main><div class="row"><div class="tarjeta card" id="card">Prueba A</div><div class="tarjeta card" id="next">Prueba B</div></div><div class="scroll" id="scroll"><div class="tall" id="tall">Desplazar</div></div><button id="native">Nativo</button><div id="auth"><form><input id="field"><button id="authButton" type="button">Acceso</button></form></div></main><script>window.count={card:0,next:0,native:0,auth:0};['card','next','native'].forEach(k=>document.getElementById(k).onclick=()=>count[k]++);authButton.onclick=()=>count.auth++;document.addEventListener('keydown',function(e){if(e.keyCode===13||e.keyCode>=37&&e.keyCode<=40)e.stopPropagation();});document.addEventListener('keyup',function(e){e.stopPropagation();});document.getElementById('scroll').addEventListener('wheel',function(e){e.stopPropagation();});window.loc=function(el){var r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};};</script>`;
async function using(n,source,html,fn){const b=new Browser(n+'-'+Date.now(),flags);try{const t=await b.tab({source,fixture:html});await t.nav(portal);await sleep(450);await fn(t);check(n+' no JS exceptions',!t.errors.length);}finally{b.close();}}
async function move(t,id){const c=await t.ev('loc(document.getElementById('+JSON.stringify(id)+'))');await t.cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:c.x,y:c.y});return c;}
async function key(t,k,code){await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:k,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key:k,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});await sleep(160);}
async function wheel(t,id,dy){const p=await move(t,id);await t.cmd('Input.dispatchMouseEvent',{type:'mouseWheel',x:p.x,y:p.y,deltaY:dy,deltaX:0});await sleep(430);}
(async()=>{
 await using('old-input',baseline,fixture,async t=>{await t.ev('preview.focus()');await move(t,'card');await key(t,'Enter',13);check('reproduce 004: preview focus and propagation prevent card OK',await t.ev('count.card===0'));});
 await using('new-input',candidate,fixture,async t=>{await t.ev('preview.focus()');await move(t,'card');await key(t,'Enter',13);check('005 OK on non-native card with focus left on preview',await t.ev('count.card===1'));
  await key(t,'ArrowRight',39);check('005 directional focus on non-native card despite stopped propagation',await t.ev('document.activeElement===next'));
  await key(t,'Enter',13);check('005 OK on D-pad selected card, not stale pointer',await t.ev('count.next===1&&count.card===1'));
  await t.ev('preview.focus()');await wheel(t,'scroll',160);check('005 wheel scrolls with background player focused and stopped bubbling',await t.ev("document.getElementById('scroll').scrollTop>=140"));
  await wheel(t,'scroll',-160);check('005 wheel scroll returns',await t.ev("document.getElementById('scroll').scrollTop<=2"));
  await t.ev('native.focus()');await move(t,'native');await key(t,'Enter',13);check('native button click exactly once despite capture',await t.ev('count.native===1'));
  await t.ev('field.focus()');await move(t,'card');await key(t,'Enter',13);check('auth focus never gets synthetic card or auth click',await t.ev('count.auth===0&&count.card===1'));
  await t.ev("field.blur();document.addEventListener('keydown',function(e){if(e.keyCode===13)e.preventDefault();},true)");await move(t,'card');await key(t,'Enter',13);check('explicit site cancellation respected',await t.ev('count.card===1'));
  await t.ev("card.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',keyCode:13,bubbles:true}));card.dispatchEvent(new KeyboardEvent('keyup',{key:'Enter',keyCode:13,bubbles:true}));");check('untrusted keys never trigger fallback',await t.ev('count.card===1'));
  check('raw key and wheel diagnostics are no longer tied to fallback success',await t.ev("__epicTV004.snapshot().some(x=>x.startsWith('Entrada real: teclas ')&&x.includes('ruedas 2'))"));
 });
 await using('journal',candidate,fixture,async t=>{check('bounded record begins on own origin',await t.ev("(function(){var raw=localStorage.getItem('__epic_own_stability_v005'),j=JSON.parse(raw);return raw.length<200&&j.state==='inicio'&&Object.keys(j).sort().join(',')==='errors,heap,last,samples,stalls,start,state,work'})()"));
  await t.ev("localStorage.setItem('__epic_own_stability_v005',JSON.stringify({start:Date.now()-350000,last:Date.now()-55000,state:'activo',errors:2,work:5}))");
  // New document while preserving origin storage; remove original unload observer by using
  // fresh execution in an isolated target after explicit synthetic prior data. Ordinary pagehide
  // may overwrite the previous state; either state is valid and must be reported safely.
  await t.nav(portal);await sleep(450);check('previous document data reported, no claim of cause',await t.ev("__epicTV004.snapshot().some(x=>x.includes('anterior ')&&!x.includes('sin datos')&&x.includes('no identifica causa'))"));
  check('no stream URL or credential fields in persisted record',await t.ev("!/(url|cookie|token|password|http)/i.test(localStorage.getItem('__epic_own_stability_v005'))"));
 });
 console.log('TOTAL',pass,'PASS',fail,'FAIL');if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
