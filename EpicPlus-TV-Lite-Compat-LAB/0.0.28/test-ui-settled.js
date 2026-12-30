'use strict';
const path=require('path'),{Browser}=require('../../lite-compat-lab/harness');
const local='file://'+path.join(__dirname,'app/index.html'),portal='https://epictvparaiphone.top/iphone/',flags='--harmony-nullish --harmony-optional-chaining';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
function check(name,ok){console.log(ok?'PASS':'FAIL',name);if(ok)pass++;else fail++;}
const mock=`if(location.protocol==='file:'){window.__calls=[];Object.defineProperty(navigator,'deviceMemory',{configurable:true,value:undefined});window.__hidden=false;Object.defineProperty(document,'hidden',{get:function(){return window.__hidden;}});window.PalmServiceBridge=function(){this.call=function(url,body){if(/getSystemInfo$/.test(url)){this.onservicecallback(JSON.stringify({returnValue:false}));return;}window.__calls.push({url:url,payload:JSON.parse(body),bridge:this});if(/stop$/.test(url)&&!window.__noStopAck){var b=this;setTimeout(function(){b.onservicecallback('{"returnValue":true}');},20);}if(/prepare$/.test(url)&&window.__throwPrepare)throw Error('test');};};window.__reply=function(value,index){window.__calls.filter(function(c){return /prepare$/.test(c.url);})[index||0].bridge.onservicecallback(value);};window.__vis=function(v){window.__hidden=v;document.dispatchEvent(new Event('visibilitychange'));};window.__key=function(k){var e=new Event('keydown',{cancelable:true});Object.defineProperty(e,'keyCode',{value:k});document.dispatchEvent(e);};}`;
const fixture='<!doctype html><meta charset=utf-8><title>Local test response</title><p id="ready">Ready</p>';
const retry="!document.getElementById('open').disabled && !document.getElementById('actions').hidden && !document.getElementById('report').hidden";
async function use(name,opts,fn){const b=new Browser(name,opts.flags);try{const t=await b.tab({source:opts.source||'',fixture});await t.nav(local);await sleep(1250);await fn(t);check(name+' no uncaught UI exceptions',t.errors.length===0);}finally{b.close();}}
(async()=>{
 await use('auto-no-flags',{source:mock},async t=>{check('unsupported syntax stays local and diagnostic visible',await t.ev("document.getElementById('open').disabled && !document.getElementById('report').hidden && __calls.length===0"));});
 await use('auto-no-bridge',{flags},async t=>{check('no bridge stays local and diagnostic visible',await t.ev("document.getElementById('open').disabled && !document.getElementById('report').hidden && location.protocol==='file:'"));});
 await use('auto-success',{flags,source:mock},async t=>{
  check('automatic launch without button press, local until acknowledgement',await t.ev("location.protocol==='file:' && __calls.length===1 && document.getElementById('actions').hidden && document.getElementById('open').disabled"));
  check('only matching random nonce sent',await t.ev("Object.keys(__calls[0].payload).join(',')==='nonce' && /^[a-f0-9]{32}$/.test(__calls[0].payload.nonce) && location.hash==='#'+__calls[0].payload.nonce"));
  await t.ev("window.dispatchEvent(new Event('load'));__vis(false);document.getElementById('open').click();__key(406)");await sleep(250);
  check('blue key works during startup, duplicate events do not prepare twice',await t.ev("__calls.length===1 && !document.getElementById('report').hidden && document.getElementById('open').disabled"));
  await t.ev("__reply(JSON.stringify({returnValue:true,prepared:true}))");await sleep(800);
  check('valid acknowledgement opens fixed portal fixture',await t.ev("location.href==="+JSON.stringify(portal)+" && document.getElementById('ready').textContent==='Ready'"));
  check('landscape TV viewport retained',await t.ev("innerWidth===1920 && innerHeight===1080"));
 });
 await use('auto-denied-retry',{flags,source:mock},async t=>{
  await t.ev("__reply(JSON.stringify({returnValue:false}));document.getElementById('open').click()");
  check('denial sends stop once and blocks retry during cleanup',await t.ev("location.protocol==='file:' && __calls.length===2 && /stop$/.test(__calls[1].url) && __calls[0].payload.nonce===__calls[1].payload.nonce"));
  await sleep(250);check('retry and diagnostics displayed after cleanup',await t.ev(retry));
  await t.ev("__reply(JSON.stringify({returnValue:true,prepared:true}));__vis(false);window.dispatchEvent(new Event('load'))");await sleep(200);
  check('late ack and repeated load cannot launch or retry automatically',await t.ev("location.protocol==='file:' && __calls.length===2"));
  await t.ev("__key(406);__key(37)");check('remote left/right focuses retry',await t.ev("document.activeElement===document.getElementById('open')"));
  await t.ev("document.getElementById('open').click();document.getElementById('open').click()");await sleep(100);
  check('manual retry single request with fresh nonce',await t.ev("__calls.length===3 && __calls[2].payload.nonce!==__calls[0].payload.nonce && location.hash==='#'+__calls[2].payload.nonce"));
  await t.ev("__reply(JSON.stringify({returnValue:true,prepared:true}),0)");await sleep(150);check('stale ack cannot validate new attempt',await t.ev("location.protocol==='file:'"));
  await t.ev("__reply(JSON.stringify({returnValue:true,prepared:true}),1)");await sleep(750);check('fresh valid retry opens portal',await t.ev("location.href==="+JSON.stringify(portal)));
 });
 await use('auto-hidden',{flags,source:mock+";window.__hidden=true;"},async t=>{
  check('initially hidden app makes no request',await t.ev("__calls.length===0"));await t.ev("__vis(false);__vis(false);");await sleep(250);check('first visibility starts exactly once',await t.ev("__calls.length===1"));
  await t.ev("__vis(true)");await sleep(100);check('hide during prepare cancels own token',await t.ev("__calls.length===2 && /stop$/.test(__calls[1].url)"));
  await t.ev("__vis(false);__reply(JSON.stringify({returnValue:true,prepared:true}))");await sleep(250);check('resume remains local with retry and no silent loop',await t.ev("location.protocol==='file:' && __calls.length===2 && "+retry));
 });
 for(const [name,value] of [['malformed','not json'],['null','null'],['partial','{"returnValue":true}']])await use('auto-'+name,{flags,source:mock},async t=>{await t.ev("__reply("+JSON.stringify(value)+")");await sleep(100);check(name+' acknowledgement fails closed',await t.ev("location.protocol==='file:' && __calls.length===2 && "+retry));});
 await use('auto-timeout',{flags,source:mock+";if(location.protocol==='file:'){var st=window.setTimeout;window.setTimeout=function(f,ms){return st(f,ms===15000?160:ms);};}"},async t=>{check('timeout sends cancellation and releases UI',await t.ev("__calls.length===2 && /stop$/.test(__calls[1].url) && document.getElementById('status').textContent.indexOf('Tiempo agotado')===0 && "+retry));});
 await use('auto-no-stop-ack',{flags,source:mock+";window.__noStopAck=true;var st=window.setTimeout;window.setTimeout=function(f,ms){return st(f,ms===1200?180:ms);};"},async t=>{await t.ev("__reply('null')");check('cleanup temporarily disables retry',await t.ev("document.getElementById('open').disabled"));await sleep(300);check('missing stop ack recovers bounded retry',await t.ev(retry));});
 await use('auto-throw',{flags,source:mock+";window.__throwPrepare=true;"},async t=>{check('synchronous bridge failure recoverable',await t.ev("location.protocol==='file:' && __calls.length===2 && "+retry));});
 await use('auto-crypto-fail',{flags,source:mock+";Object.defineProperty(window.crypto,'getRandomValues',{value:function(){throw Error('test');}});"},async t=>{check('random generator failure prevents service request',await t.ev("__calls.length===0 && "+retry));});
 console.log('TOTAL',pass,'PASS',fail,'FAIL');if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
