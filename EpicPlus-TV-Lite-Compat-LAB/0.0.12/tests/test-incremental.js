'use strict';
const fs=require('fs'),path=require('path'),{Browser}=require('../lite-compat-lab/harness'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const flags='--harmony-nullish --harmony-optional-chaining';
const fixture=`<!doctype html><meta charset=utf-8><style>body{margin:0}.canal-logo{width:120px;aspect-ratio:2/1}.rueda .hueco{width:90px;aspect-ratio:3/1}.pantalla{width:120px;aspect-ratio:2/1}.pantalla:has(> .poster:not([hidden])){opacity:.5}</style><main id="cards"></main><section id="other"></section><script>
window.card=function(){var n=document.createElement('div');n.className='canal-logo';n.textContent='fixture';return n;};
for(var i=0;i<120;i++)cards.appendChild(card());
window.rotate=function(){cards.removeChild(cards.firstElementChild);cards.appendChild(card());};
window.count=function(){var s=__epicTV004.snapshot(),a=s.find(x=>x.startsWith('Carga de adaptación:')),m=a.match(/lotes (\\d+) · ratios completos (\\d+) · lecturas (\\d+) · relaciones (\\d+)/);return {runs:+m[1],full:+m[2],reads:+m[3],relations:+m[4],geometry:cards.lastElementChild?cards.lastElementChild.offsetHeight:0,tracked:+s[0].match(/proporciones (\\d+)/)[1]};};
</script>`;
let passes=0;
function check(name,ok){if(!ok)throw Error(name);console.log('PASS',name);passes++;}
(async()=>{for(const folder of ['tv009','tv012']){const source=fs.readFileSync(path.resolve(__dirname,'../'+folder+'/packed/service/early-script.js'),'utf8'),b=new Browser('incremental-'+folder+'-'+Date.now(),flags);
try{const t=await b.tab({source,fixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(700);
const before=await t.ev('count()');check(folder+' initial geometry',before.geometry===60&&before.tracked===120);
for(let i=0;i<25;i++){await t.ev('rotate()');await sleep(180);check(folder+' replacement geometry '+(i+1),await t.ev('cards.lastElementChild.offsetHeight===60'));}
const after=await t.ev('count()');console.log('COMPARE',folder,JSON.stringify({reads:after.reads-before.reads,full:after.full-before.full,relations:after.relations-before.relations,tracked:after.tracked}));
check(folder+' bounded tracked count',after.tracked===120);
if(folder==='tv012'){check('ratio-only changes do not perform global scan',after.full===before.full&&after.reads-before.reads<=30&&after.relations===before.relations);
await t.ev("other.innerHTML='<div class=rueda><div class=hueco>fixture</div></div>'");await sleep(220);check('nested ancestor-dependent selector',await t.ev("other.querySelector('.hueco').offsetHeight===30"));
await t.ev("other.firstElementChild.remove()");await sleep(220);check('detached nested ratio released',await t.ev("count().tracked===120"));
await t.ev("cards.lastElementChild.className='not-card'");await sleep(220);check('class removal invalidates ratio',await t.ev("count().tracked===119"));
await t.ev("cards.lastElementChild.className='canal-logo'");await sleep(220);check('class restoration',await t.ev("count().tracked===120&&count().geometry===60"));
await t.ev("other.innerHTML='<div class=pantalla><div class=poster hidden></div></div>'");await sleep(220);await t.ev("other.querySelector('.poster').hidden=false");await sleep(220);check('relation remains functional',await t.ev("getComputedStyle(other.firstElementChild).opacity==='0.5'"));
await t.ev("cards.replaceChildren();for(var i=0;i<650;i++)cards.appendChild(card());");await sleep(450);check('600 item retention bound',await t.ev("count().tracked<=600&&Array.from(cards.children).every(x=>x.offsetHeight===60)"));
await t.ev("cards.replaceChildren();other.replaceChildren();");await sleep(450);check('all detached nodes released',await t.ev("count().tracked===0"));
}check(folder+' no JS exceptions',!t.errors.length);
}finally{b.close();}}
console.log('TOTAL',passes,'PASS 0 FAIL');
})().catch(e=>{console.error(e);process.exitCode=1;});
