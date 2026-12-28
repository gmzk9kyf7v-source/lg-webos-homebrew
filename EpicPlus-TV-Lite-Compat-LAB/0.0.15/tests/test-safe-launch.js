'use strict';const path=require('path'),{Browser}=require('../lite-compat-lab/harness'),flags='--harmony-nullish --harmony-optional-chaining',local='file://'+path.join(__dirname,'packed/app/index.html'),sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
function check(n,v){console.log(v?'PASS':'FAIL',n);v?pass++:fail++;}
async function use(name,prep,model,fn){const b=new Browser('safe008-'+name+'-'+Date.now(),flags);try{const src=`if(location.protocol==='file:'){window.calls=[];window.modelCalls=0;window.PalmServiceBridge=function(){this.call=function(url,body){if(/getSystemInfo$/.test(url)){modelCalls++;if(${JSON.stringify(model)}!==null)this.onservicecallback(JSON.stringify({returnValue:true,modelName:${JSON.stringify(model)}}));return;}calls.push({url:url,payload:JSON.parse(body)});};};${prep}}`;const t=await b.tab({source:src,fixture:'<!doctype html><p>own fixture</p>'});await t.nav(local);await sleep(450);await fn(t);check(name+' no JS exceptions',!t.errors.length);}finally{b.close();}}
const record=(state,at,attempts)=>"localStorage.setItem('__epic_own_local_launch_v015',JSON.stringify({version:\"0.0.15\",at:Date.now()-"+at+",state:"+JSON.stringify(state)+(attempts?",attempts:["+attempts.map(v=>'Date.now()-'+v).join(',')+"]":"")+"}))";
const automatic=async(t,n,profile)=>{check(n+' starts once without diagnostic',await t.ev("calls.length===1&&/prepare$/.test(calls[0].url)&&document.querySelector('#report').hidden&&modelCalls===1"));check(n+' only fixed profile and nonce',await t.ev("calls[0].payload.profile==="+(profile?JSON.stringify(profile):'undefined')+"&&/^[a-f0-9]{32}$/.test(calls[0].payload.nonce)&&!JSON.stringify(calls).includes('OLED')"));};
const blocked=async(t,n)=>{check(n+' protection blocks unattended loop',await t.ev("calls.length===0&&!document.querySelector('#open').disabled&&!document.querySelector('#report').hidden"));await t.ev("document.querySelector('#open').click()");await sleep(150);check(n+' explicit retry once',await t.ev("calls.length===1&&/prepare$/.test(calls[0].url)"));};
(async()=>{
 await use('upgrade-legacy',record('abierto',200000,[500000,200000]).replace('v015','v005').replace('version:\"0.0.15\",',''),'OLED65C1',t=>automatic(t,'previous version guard ignored','compact'));
 await use('old-recent',record('abierto',300000),'OLED65C1',t=>automatic(t,'normal reopening','compact'));
 await use('fresh','', '43UK6300',t=>automatic(t,'small TV','large'));
 await use('unknown','', 'HE_DTV_unknown_model',t=>automatic(t,'unknown model fallback'));
 await use('api-timeout','',null,t=>automatic(t,'API timeout fallback'));
 await use('old-record',record('abierto',800000),'55UN7300',t=>automatic(t,'record expired','balanced'));
 await use('recent-one',record('preparando',300000,[300000]),'OLED77C1',t=>automatic(t,'one interrupted start','compact'));
 await use('repeated',record('abierto',10000,[50000,10000]),'OLED65C1',t=>blocked(t,'two rapid confirmed starts'));
 await use('ordinary-reopen',record('abierto',200000,[500000,200000]),'OLED65C1',t=>automatic(t,'confirmed starts outside rapid window','compact'));
 await use('interrupted-repeated',record('preparando',200000,[500000,200000]),'OLED65C1',t=>blocked(t,'two unconfirmed starts in longer window'));
 await use('failed-repeated',record('fallo',200000,[500000,200000]),'OLED65C1',t=>blocked(t,'two failed starts in longer window'));
 await use('closed-local',record('cerrado',1000,[10000,5000]),'OLED65C1',t=>automatic(t,'confirmed local close','compact'));
 await use('storage-unavailable',"Object.defineProperty(window,'localStorage',{configurable:true,get:function(){throw new Error('test denied')}})",null,t=>blocked(t,'storage unavailable'));
 console.log('TOTAL',pass,'PASS',fail,'FAIL');if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
