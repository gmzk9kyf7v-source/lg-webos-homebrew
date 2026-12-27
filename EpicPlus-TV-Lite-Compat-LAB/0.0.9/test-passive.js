'use strict';const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const flag='--harmony-nullish --harmony-optional-chaining',candidate=fs.readFileSync(path.join(__dirname,'packed/service/early-script.js'),'utf8');
const prep=`(function(){var now=Date.now(),id=-500,pending=new Map(),st=window.setTimeout,ct=window.clearTimeout;Date.now=function(){return now;};window.setTimeout=function(fn,ms){if(ms!==60000)return st.apply(this,arguments);pending.set(--id,fn);return id;};window.clearTimeout=function(id){if(id<=-500)pending.delete(id);else ct(id);};window.advance=function(){now+=60000;var fs=Array.from(pending.values());pending.clear();fs.forEach(function(fn){fn();});return pending.size;};window.pendingCount=function(){return pending.size;};})();`;
const fixture=`<!doctype html><meta charset=utf-8><video id="v"></video><script>
window.sim={paused:false,ended:false,seeking:false,time:8,frames:25,rate:1,play:0};['paused','ended','seeking'].forEach(function(k){Object.defineProperty(v,k,{get:function(){return sim[k];}});});Object.defineProperty(v,'videoWidth',{get:function(){return 1280;}});Object.defineProperty(v,'videoHeight',{get:function(){return 720;}});Object.defineProperty(v,'currentTime',{get:function(){return sim.time;}});Object.defineProperty(v,'playbackRate',{get:function(){return sim.rate;}});v.getVideoPlaybackQuality=function(){return{totalVideoFrames:sim.frames,droppedVideoFrames:0};};v.play=function(){sim.play++;return Promise.resolve();};window.row=function(){return __epicTV004.snapshot().find(x=>x.startsWith('Observación pasiva:'));};window.j=function(){return JSON.parse(localStorage.getItem('__epic_own_stability_v005'));};
</script>`;
let pass=0;function check(n,x){if(!x)throw Error(n);console.log('PASS',n);pass++;}
async function use(name,extra,fn){let b=new Browser('passive-'+name+'-'+Date.now(),flag);try{const t=await b.tab({source:prep+extra+candidate,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(450);await fn(t);check(name+' no JS exceptions',!t.errors.length);}finally{b.close();}}
(async()=>{await use('normal','',async t=>{
check('exactly one pending heartbeat',await t.ev('pendingCount()===1'));
check('first sample establishes baseline',await t.ev("advance()===1&&j().samples===1&&j().stalls===0"));
check('one low-progression interval does not warn',await t.ev("advance()===1&&j().stalls===0"));
check('second low-progression interval warns once',await t.ev("advance()===1&&j().stalls===1&&row().includes('sin avance 1')"));
check('continuing stall does not increment on every sample',await t.ev("advance()===1&&j().stalls===1"));
check('advancing frames and time resets low-progress streak',await t.ev("sim.time+=60;sim.frames+=1500;advance()===1&&j().stalls===1"));
check('pause resets baseline',await t.ev("sim.paused=true;v.dispatchEvent(new Event('pause'));advance();advance();j().stalls===1"));
check('resuming starts new baseline',await t.ev("sim.paused=false;advance();advance();j().stalls===1"));
check('a seek clears apparent failure',await t.ev("sim.time=0;sim.frames=1;v.dispatchEvent(new Event('seeking'));advance();advance();j().stalls===1"));
check('passive sampler never calls play or changes rate',await t.ev("sim.play===0&&sim.rate===1&&!v.src"));
check('snapshot is read-only',await t.ev("var before=localStorage.getItem('__epic_own_stability_v005');row();row();before===localStorage.getItem('__epic_own_stability_v005')"));
check('pagehide suspends heartbeat and BFCache restoration resumes once',await t.ev("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));var stopped=pendingCount()===0;window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));stopped&&pendingCount()===1"));
check('hidden tab stops heartbeat',await t.ev("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));pendingCount()===0&&j().state==='oculto'"));
check('visible tab resumes exactly once',await t.ev("Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));pendingCount()===1"));
check('record bounded and no identifiers',await t.ev("var s=localStorage.getItem('__epic_own_stability_v005');s.length<512&&!/(url|cookie|token|password|http)/i.test(s)"));
});
await use('frame-evidence','',async t=>{
  check('single native quality query per heartbeat',await t.ev("window.qualityQueries=0;sim.drops=0;v.getVideoPlaybackQuality=()=>{qualityQueries++;return {totalVideoFrames:sim.frames,droppedVideoFrames:sim.drops}};advance();qualityQueries===1"));
  check('clock advancing with only discarded frames distinguished',await t.ev("sim.time+=60;sim.frames+=100;sim.drops+=100;advance();__epicTV004.snapshot().some(x=>x.includes('sólo descartes en intervalo')&&x.includes('intervalos sólo descartes 1'))"));
  check('valid displayed-frame estimate not counted as discard-only',await t.ev("sim.time+=60;sim.frames+=100;advance();__epicTV004.snapshot().some(x=>x.includes('intervalos sólo descartes 1'))"));
  check('clock advancing but total unchanged distinguished',await t.ev("sim.time+=60;advance();__epicTV004.snapshot().some(x=>x.includes('reloj sin frames 1'))"));
  check('counter reset does not create false positives',await t.ev("sim.time+=60;sim.frames=1;sim.drops=0;advance();__epicTV004.snapshot().some(x=>x.includes('intervalos sólo descartes 1'))"));
  check('missing video explicitly detected',await t.ev("v.remove();advance();__epicTV004.snapshot().some(x=>x.includes('Muestra vídeo: sin vídeo en DOM'))"));
});
await use('storage-disabled',"Storage.prototype.setItem=function(){throw new Error('test quota');};",async t=>{check('sampler still runs when storage unavailable',await t.ev("advance()===1&&row().includes('muestras 1')"));check('no retry loop',await t.ev('pendingCount()===1'));});
console.log('TOTAL',pass,'PASS 0 FAIL');
})().catch(e=>{console.error(e);process.exitCode=1;});
