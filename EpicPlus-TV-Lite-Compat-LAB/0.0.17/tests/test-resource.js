'use strict';const path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms)),flags='--harmony-nullish --harmony-optional-chaining',local='file://'+path.join(__dirname,'packed/app/index.html');
const options=[
 {name:'old-system',sdk:'4.9.0',model:'43UK6300',memory:4,want:'lean',profile:'large'},
 {name:'small-memory',sdk:'9.0.0',memory:1,want:'lean'},
 {name:'new-system',sdk:'9.1.0',model:'OLED65C1',memory:4,want:'standard',profile:'compact'},
 {name:'public-js-capacity',sdk:'9.0.0',memory:8,ddr:'1.5G',want:'lean'},
 {name:'absent APIs',want:undefined},
 {name:'deadline',missing:true,want:undefined},
 {name:'invalid data',sdk:'not valid',memory:-1,ddr:'serial 99',want:undefined},
 {name:'late public callback',sdk:'5.0.0',ddr:'8G',late:true,want:'lean'}
];
(async()=>{for(const x of options){const b=new Browser('res009-'+x.name+'-'+Date.now(),flags);try{const p=JSON.stringify(x),src=`if(location.protocol==='file:'){const t=${p};window.calls=[];window.modelCalls=0;Object.defineProperty(navigator,'deviceMemory',{value:t.memory,configurable:true});if(t.ddr)window.webOS={deviceInfo:cb=>setTimeout(()=>cb({ddrSize:t.ddr,serial:'TEST_PRIVATE'}),t.late?400:15)};window.PalmServiceBridge=function(){this.call=function(url,body){if(/getSystemInfo$/.test(url)){modelCalls++;if(!t.missing)this.onservicecallback(JSON.stringify({returnValue:true,modelName:t.model,sdkVersion:t.sdk,serial:'TEST_PRIVATE'}));return;}calls.push(JSON.parse(body));};};}`;let t=await b.tab({source:src,fixture:'<!doctype html>fixture'});await t.nav(local);await sleep(550);
let r=await t.ev('({calls,modelCalls})');let req=r.calls[0];if(r.calls.length!==1||r.modelCalls!==1||!req||req.resource!==x.want||req.profile!==x.profile||!Object.keys(req).every(k=>['nonce','profile','resource'].includes(k))||JSON.stringify(req).includes('TEST_PRIVATE')||t.errors.length)throw Error(x.name+' '+JSON.stringify(r));console.log('PASS',x.name,JSON.stringify({resource:req.resource,profile:req.profile}));}finally{b.close();}}})().catch(e=>{console.error(e);process.exitCode=1});
