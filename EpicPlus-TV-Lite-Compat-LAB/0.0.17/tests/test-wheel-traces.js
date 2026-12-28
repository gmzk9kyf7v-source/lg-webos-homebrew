'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness');
const root=__dirname,portal='https://epictvparaiphone.top/iphone/',flags='--harmony-nullish --harmony-optional-chaining';
const old=fs.readFileSync(path.join(root,'../autostart-lab/packed/service/early-script.js'),'utf8'),now=fs.readFileSync(path.join(root,process.env.EPIC_PACKED||'packed/service/early-script.js'),'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
function check(name,ok){console.log(ok?'PASS':'FAIL',name);if(ok)pass++;else fail++;}
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
const fixture=`<!doctype html><meta charset=utf-8><style>
html,body{margin:0}body{min-height:100vh;background:#eee}button{border:0;background:#ccc;display:block;}
main{padding:10px} .row{display:flex;gap:12px} .canal-ficha{width:240px;padding:0;display:block}
.canal-logo{width:240px;position:relative;background:#fff;aspect-ratio:2 / 1;overflow:hidden}
.canal-logo img{position:absolute;inset:10%;width:80%;height:80%}
.tt-img{width:228px;position:relative;overflow:hidden;aspect-ratio:228 / 118}
.pantalla{position:relative;width:640px;aspect-ratio:16 / 9;background:#ddd}
.pantalla>video{position:absolute;inset:0;width:100%;height:100%}
.pantalla:has(> .poster:not([hidden])) > video{visibility:hidden}
.pantalla:has(.datos.fuera) .ind{opacity:.5}
html:is(.tele,.wide) .layout{width:350px;height:40px;background:green}
html:has(#caja:not([hidden])) .hidebar{display:none}
.pn-cover{width:150px;height:auto;aspect-ratio:2/3}
@media(min-width:1000px){html.tele .viewport{height:10dvh;width:200px;background:#888}}
.a{position:relative;width:180px;height:100px}.b{position:absolute;inset:10px 20px 30px 40px}
.scroll{height:170px;width:280px;overflow:auto;background:#abb}.tall{height:700px}
#outside{margin-top:1100px;height:100px}.guard{height:60px}.fake{display:block;width:160px;height:40px}
#second{position:absolute;left:380px;top:0;width:160px;height:40px}
#auth{position:fixed;right:5px;bottom:10px;width:200px;height:100px;background:#aaa}
</style><main><div class="row"><button id="channel" class="canal-ficha"><div class="canal-logo"><img src="${image}"></div>Canal de prueba</button><button id="event" class="tarjeta"><div class="tt-img"></div>Evento de prueba</button><img class="pn-cover" id="cover" src="${image}"></div>
<div class="layout" id="layout">Layout TV</div><div class="viewport" id="viewport"></div><div class="a"><div class="b" id="inset"></div></div>
<div class="pantalla" id="screen"><video id="v"></video><div class="poster" id="poster" hidden></div><div class="datos" id="data"></div><span class="ind" id="ind">indicator</span></div>
<div id="caja" hidden></div><div class="hidebar" id="hidebar">Menu</div>
<div id="vista-inicio"><button class="tarjeta" id="select">Select</button></div><div id="vista-vivo"><button class="tarjeta">Other</button></div>
<div id="scroll" class="scroll"><div class="tall" id="tall">Scroll surface</div></div>
<div id="pointerButtons" style="position:relative;height:100px"><button id="native" class="fake">Native</button><div id="fake" role="button" tabindex="0" class="fake">Custom</div><button id="second">Other</button></div>
<div id="auth" class="velo centro bloqueo" hidden><form><input id="input"><button type="button" id="authButton">Acceso</button></form></div>
<div id="outside">Bottom</div></main><script>
document.documentElement.classList.add('tele');window.count={native:0,fake:0,channel:0,second:0,auth:0};
['native','fake','channel','second'].forEach(function(k){document.getElementById(k).onclick=function(){count[k]++;}});
document.getElementById('authButton').onclick=function(){count.auth++;};
window.selection=false;document.getElementById('select').onclick=function(){try{var nodes=document.querySelectorAll(':is(#vista-vivo, #vista-inicio) .tarjeta');window.selection=nodes.length===2;}catch(e){window.selectionError=e.name;}};
window.dims=function(){var logo=document.querySelector('.canal-logo'),r=logo.getBoundingClientRect();return {logo:[r.width,r.height],event:document.querySelector('.tt-img').offsetHeight,video:document.querySelector('.pantalla').offsetHeight,layout:document.querySelector('#layout').offsetHeight,inset:[inset.offsetLeft,inset.offsetTop,inset.offsetWidth,inset.offsetHeight],viewport:document.querySelector('#viewport').offsetHeight,cover:document.querySelector('#cover').offsetHeight};};
window.go=function(el){el.scrollIntoView({block:'center'});var r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};}
</script>`;
async function use(name,source,fn){let b=new Browser(name+'-'+Date.now(),flags);try{const t=await b.tab({source,fixture});await t.nav(portal);await sleep(550);await fn(t);check(name+' no uncaught JavaScript exceptions',t.errors.length===0);}finally{b.close();}}
async function move(t,id){const c=await t.ev('go(document.getElementById('+JSON.stringify(id)+'))');await t.cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:c.x,y:c.y});return c;}
async function key(t,key,k){await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key,windowsVirtualKeyCode:k,nativeVirtualKeyCode:k});await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key,windowsVirtualKeyCode:k,nativeVirtualKeyCode:k});await sleep(130);}
(async()=>{
 await use('baseline',old,async t=>{const x=await t.ev('dims()');console.log('BASELINE',x);check('reproduce missing logo height and hero height',x.logo[1]===0&&x.video<30);check('reproduce unsupported CSS layout selectors',x.layout===18||x.layout<40);await t.ev("document.getElementById('select').click()");check('reproduce selection exception',await t.ev("window.selection===false&&window.selectionError==='SyntaxError'"));});
 await use('candidate',now,async t=>{
  const x=await t.ev('dims()');console.log('CANDIDATE',x);
  check('channel logo restores 2:1, no image source change',x.logo[0]===240&&x.logo[1]===120&&await t.ev("document.querySelector('.canal-logo img').getAttribute('src').indexOf('data:image/png')===0"));
  check('event card restores 228:118 geometry',x.event===118);check('hero restores original 16:9',x.video===360);check('movie cover preserves 2:3',x.cover===225);
  check('TV :is layout and nested @media restored',x.layout===40&&x.viewport===108);check('inset all sides restored',x.inset.join(',')==='40,10,120,60');
  await t.ev("document.getElementById('select').click()");check('selection JS fallback matches both sections',await t.ev('window.selection===true&&!window.selectionError'));
  check('other invalid selectors still throw',await t.ev("(function(){try{document.querySelectorAll('[');return false;}catch(e){return e.name==='SyntaxError';}})()"));
  await t.ev("poster.hidden=false;data.classList.add('fuera');caja.hidden=false");await sleep(220);
  check(':has child, descendant and root visibility conditions',await t.ev("getComputedStyle(v).visibility==='hidden'&&getComputedStyle(ind).opacity==='0.5'&&getComputedStyle(hidebar).display==='none'"));
  await t.ev("poster.hidden=true;data.classList.remove('fuera');caja.hidden=true");await sleep(220);
  check('dynamic state reversal preserves intended visibility',await t.ev("getComputedStyle(v).visibility==='visible'&&getComputedStyle(ind).opacity==='1'&&getComputedStyle(hidebar).display!=='none'"));
  await t.ev("document.querySelector('.canal-logo').style.width='300px'");await sleep(220);check('ratio recalculates on resize',await t.ev("document.querySelector('.canal-logo').offsetHeight===150"));
  await t.ev("var b=document.createElement('div');b.className='canal-logo';b.style.width='180px';document.querySelector('main').appendChild(b)");await sleep(220);check('dynamic catalogue item gets a ratio',await t.ev("document.querySelectorAll('.canal-logo')[1].offsetHeight===90"));
  await t.ev("document.querySelectorAll('.canal-logo')[1].remove()");await sleep(220);check('removed card released by bounded sizing observer',await t.ev("!document.querySelectorAll('.canal-logo')[1]&&__epicTV004.snapshot()[0].indexOf('proporciones 4')>=0"));
  await t.ev("document.querySelector('#scroll').scrollIntoView({block:'center'});document.querySelector('#scroll').scrollTop=0");await t.ev("window.wheelTrace=[];window.addEventListener('wheel',function(e){wheelTrace.push({target:e.target.id,delta:e.deltaY,top:document.querySelector('#scroll').scrollTop,hit:document.elementFromPoint(e.clientX,e.clientY).id})},true)");if(process.env.SETTLE)await sleep(250);const r=await t.ev("(function(){var r=document.querySelector('#scroll').getBoundingClientRect();return {x:r.left+80,y:r.top+50};})()");
  await t.cmd('Input.dispatchMouseEvent',{type:'mouseWheel',x:r.x,y:r.y,deltaY:180,deltaX:0});await sleep(180);console.log('WHEEL DOWN',await t.ev("({top:document.querySelector('#scroll').scrollTop,events:wheelTrace,diag:__epicTV004.snapshot().slice(2,4)})"));check('trusted wheel scrolls nested content',await t.ev("document.querySelector('#scroll').scrollTop>=170"));
  await t.cmd('Input.dispatchMouseEvent',{type:'mouseWheel',x:r.x,y:r.y,deltaY:-180,deltaX:0});await sleep(450);console.log('WHEEL UP',await t.ev("({top:document.querySelector('#scroll').scrollTop,events:wheelTrace,diag:__epicTV004.snapshot().slice(2,4)})"));check('trusted wheel scrolls back up',await t.ev("document.querySelector('#scroll').scrollTop<=2"));
  await t.cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:r.x,y:r.y+70});await t.cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y+70,button:'left',clickCount:1});await t.cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:r.x,y:r.y+10,button:'left',buttons:1});await t.cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y+10,button:'left',clickCount:1});await sleep(150);
  check('drag on noninteractive surface scrolls',await t.ev("document.querySelector('#scroll').scrollTop>=50"));await sleep(260);
  await move(t,'channel');await t.ev("document.activeElement.blur()");await key(t,'Enter',13);check('OK at pointer activates the channel once',await t.ev('count.channel===1'));
  await move(t,'native');await t.ev("document.getElementById('native').focus()");await key(t,'Enter',13);await sleep(100);check('native focused OK not duplicated',await t.ev('count.native===1'));
  await move(t,'fake');await t.ev("document.activeElement.blur()");await key(t,'Enter',13);check('focusable custom click activated once',await t.ev('count.fake===1'));
  await t.ev("document.getElementById('native').focus()");await key(t,'ArrowRight',39);check('arrow focus moves to visible target',await t.ev("document.activeElement.id==='second'"));
  await t.ev("document.getElementById('auth').hidden=false;document.getElementById('input').focus()");await key(t,'Enter',13);check('auth input is not activated by compatibility fallback',await t.ev('count.auth===0&&count.channel===1'));
  await t.ev("document.getElementById('auth').hidden=true;document.activeElement.blur()");
  await t.ev("document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:406,bubbles:true}));document.querySelector('[data-diag-index=\"0\"]').click()");check('diagnosis includes CSS, media, HTTP and input counters',await t.ev("(function(){var p=document.querySelector('[data-epic-compat-report]');return !!p&&p.textContent.includes('CSS reparadas')&&p.textContent.includes('Mando:')&&p.textContent.includes('HTTP observado')&&p.textContent.includes('Códecs:');})()"));
  await t.ev("document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:461,bubbles:true}));document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:461,bubbles:true}))");check('back closes diagnostics',await t.ev("!document.querySelector('[data-epic-compat-report]')"));
  await t.ev("(function(){var list=document.createElement('div');list.id='more';var f=document.createDocumentFragment();for(var i=0;i<200;i++){var n=document.createElement('div');n.className='canal-logo';n.style.width='180px';f.appendChild(n);}list.appendChild(f);document.body.appendChild(list);})()");await sleep(350);
  check('200 added graphics preserve proportions in one bounded batch',await t.ev("Array.prototype.every.call(document.querySelectorAll('#more .canal-logo'),function(n){return n.offsetHeight===90})"));
  await t.ev("document.getElementById('more').remove()");await sleep(350);
  check('batch removed from tracked sizing state',await t.ev("__epicTV004.snapshot()[0].includes('proporciones 4')"));
  console.log('DIAG',await t.ev('__epicTV004.snapshot()'));
  await t.nav('https://example.test/');await sleep(250);check('no injection on foreign origin',await t.ev('!window.__epicTV004'));
 });
 console.log('TOTAL',pass,'PASS',fail,'FAIL');if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
