'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),{Browser}=require('../lite-compat-lab/harness'),{fixture,flags}=require('./fixture-base'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ports=['inicio','vivo','canales','pelis','buscar','perfil'];
const sources={'011':path.join(__dirname,'../tv011-stress/extract/usr/palm/services/com.local.epicplus.tv.lite.compatservice.bridge/early-script.js'),'014':path.join(__dirname,'../tv014-final/packed/service/early-script.js'),'015':path.join(__dirname,'../tv015/packed/service/early-script.js'),'016':path.join(__dirname,'../tv016/packed/service/early-script.js'),'017':path.join(__dirname,'../tv017/packed/service/early-script.js'),'018':path.join(__dirname,'../tv018/packed/service/early-script.js'),'019':path.join(__dirname,'../tv019/packed/service/early-script.js'),'020':path.join(__dirname,'../tv020/packed/service/early-script.js'),'021':path.join(__dirname,'../tv021/packed/service/early-script.js'),'022':path.join(__dirname,'../tv022/packed/service/early-script.js'),'024':path.join(__dirname,'../tv024/packed/service/early-script.js'),'025':path.join(__dirname,'../tv025/packed/service/early-script.js'),'026':path.join(__dirname,'../tv026/packed/service/early-script.js'),'027':path.join(__dirname,'packed/service/early-script.js'),'027r2':path.join(__dirname,'../tv027r2/packed/service/early-script.js'),'027orig':path.join(__dirname,'../tv027/packed/service/early-script.js')};
const targetVer=process.argv[2]||'027',engine=process.env.EPIC_CHROME79?'modern':'79';
const prep=`(function(){
 let p=null,sequence=0,frames=[],lastFrame=null,long=[],collect=false;
 function frame(now){if(collect&&lastFrame!==null)frames.push(now-lastFrame);lastFrame=now;requestAnimationFrame(frame)}requestAnimationFrame(frame);
 try{if(typeof PerformanceObserver==='function'){const observer=new PerformanceObserver(list=>{if(collect)for(const e of list.getEntries())long.push(e.duration)});observer.observe({entryTypes:['longtask']});}}catch(e){}
 window.__stressArm=function(kind){p={id:++sequence,kind,down:null,action:null,raf:null,done:false};return p.id};
 window.addEventListener('keydown',e=>{if(p&&!p.done&&e.isTrusted&&p.down===null)p.down=performance.now()},true);
 function complete(kind,target){if(!p||p.done||p.down===null||p.kind!==kind||p.action!==null)return;const x=p;x.action=performance.now()-x.down;x.target=target?(target.dataset.index||target.dataset.ir||target.textContent.trim().slice(0,20)):'';requestAnimationFrame(()=>{x.raf=performance.now()-x.down;x.done=true;});}
 window.addEventListener('focusin',e=>complete('focus',e.target),true);
 window.addEventListener('click',e=>complete('click',e.target.closest('button')||e.target),true);
 window.__stressRead=()=>p;
 window.__stressStart=()=>{frames=[];long=[];lastFrame=null;collect=true};
 window.__stressStop=()=>{collect=false;return {frames,long}};
})();`;
const addon=`<script>
window.__geo=function(){
 const sec=Array.from(document.querySelectorAll('main>section')).find(x=>!x.hidden),vw=innerWidth,vh=innerHeight,nav=document.querySelector('#barra-tele'),vis=n=>!!n&&n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0;
 function box(sel,root){let e=(root||document).querySelector(sel);if(!vis(e))return null;let r=e.getBoundingClientRect();return {w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10,x:Math.round(r.left),y:Math.round(r.top)}};
 const navBox=box('#barra-tele'),icons=Array.from(nav.querySelectorAll('.bt')).map(n=>n.getBoundingClientRect());
 const out={section:sec.id.replace('vista-',''),viewport:[vw,vh],nav:navBox,icon:box('.bt svg'),poster:box('.pn-cover',sec),channel:box('.canal-logo',sec),event:box('.tt-img',sec),button:box('.perfil-fila',sec),input:box('input',sec),rank:box('.pn-num',sec),pageOverflow:document.documentElement.scrollWidth-vw,navButtons:icons.length,navWithin:icons.every(r=>r.left>=-1&&r.right<=vw+1&&r.top>=-1&&r.bottom<=vh+1),cards:sec.querySelectorAll('.pn-cover,.canal-logo,.tt-img').length,invalid:Array.from(sec.querySelectorAll('.pn-cover,.canal-logo,.tt-img')).filter(n=>{if(n.closest('[hidden]'))return false;let r=n.getBoundingClientRect();return r.width<1||r.height<1}).length};
 return out;
};
window.__augment=function(n){let root=document.querySelector('#gridPelis');for(let i=0;i<n;i++){let b=document.createElement('button');b.className='pn-carta';b.dataset.index=1000+i;b.innerHTML='<div class="pn-cover"></div><div class="pn-n">Muestra '+i+'</div>';root.appendChild(b)}};
window.__section=()=>Array.from(document.querySelectorAll('main>section')).find(x=>!x.hidden).id.replace('vista-','');
window.__clickTotal=()=>window.clicks.length;
window.__change=function(){let grid=document.querySelector('#gridPelis');for(let i=0;i<8;i++){let x=grid.children[(i+window.__churnIndex)%grid.children.length];x.classList.toggle('stress-change');x.querySelector('.pn-n').textContent='Muestra '+window.__churnIndex+' '+i;}window.__churnIndex++;};window.__churnIndex=0;
</script>`;
const testFixture=fixture+addon;
const pct=(xs,p)=>{if(!xs.length)return null;let x=xs.slice().sort((a,b)=>a-b);return Math.round(x[Math.min(x.length-1,Math.ceil(x.length*p)-1)]*10)/10};
const summarize=xs=>({n:xs.length,p50:pct(xs,.5),p95:pct(xs,.95),p99:pct(xs,.99),max:pct(xs,1)});
function aggregate(rows){return {actions:summarize(rows.filter(x=>x.ok&&x.action!==null).map(x=>x.action)),nextFrame:summarize(rows.filter(x=>x.ok&&x.raf!==null).map(x=>x.raf)),failed:rows.filter(x=>!x.ok).length,total:rows.length}}
async function press(t,key,code,kind,verify,interval=110){let start=Date.now();await t.ev('__stressArm('+JSON.stringify(kind)+')');await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});let q;for(let i=0;i<16;i++){await sleep(12);q=await t.ev('__stressRead()');if(q.done)break} let ok=!!q&&q.done&&await t.ev(verify);if(Date.now()-start<interval)await sleep(interval-(Date.now()-start));return {ok,action:q&&q.action,raf:q&&q.raf,target:q&&q.target,wall:Date.now()-start};}
async function tab(t,section,interval){await t.ev('document.querySelector("#barra-tele [data-ir='+section+']").focus()');let count=await t.ev('__clickTotal()');return press(t,'Enter',13,'click','__section()==='+JSON.stringify(section)+'&&__clickTotal()==='+(count+1),interval)}
const first={inicio:'#inicioPelis .pn-carta',vivo:'#vivoEventos .tarjeta',canales:'#canalesTodos .canal-ficha',pelis:'#pelisTodas .pn-carta',buscar:'#buscarPelis .pn-carta',perfil:'#vista-perfil .perfil-fila'};
async function move(t,section,dir,interval){
 await t.ev('window.__previousFocus=document.activeElement');return press(t,dir===1?'ArrowRight':'ArrowLeft',dir===1?39:37,'focus','document.activeElement!==__previousFocus&&!!document.activeElement.closest("#vista-'+section+'")&&document.activeElement.hasAttribute("data-epic-focus")',interval);}
async function keySeries(t,section,count,interval){let r=[];await t.ev('document.querySelector('+JSON.stringify(first[section])+').focus()');if(section==='perfil'){let clicks=await t.ev('__clickTotal()');r.push({...await press(t,'Enter',13,'click','__clickTotal()==='+(clicks+1),interval),type:'OK',section});return r;}for(let i=0;i<count;i++){let dir=i%6<3?1:-1;let a=await move(t,section,dir,interval);r.push({...a,type:'arrow',section});if(!a.ok){await t.ev('document.querySelector('+JSON.stringify(first[section])+').focus()');}}
 let clicks=await t.ev('__clickTotal()');r.push({...await press(t,'Enter',13,'click','__clickTotal()==='+(clicks+1),interval),type:'OK',section});return r;}
async function metrics(t){const a=(await t.cmd('Performance.getMetrics')).metrics;let v=Object.fromEntries(a.map(x=>[x.name,x.value]));return {heap:v.JSHeapUsedSize,nodes:v.Nodes,listeners:v.JSEventListeners,layout:v.LayoutDuration,script:v.ScriptDuration,task:v.TaskDuration,layouts:v.LayoutCount,recalc:v.RecalcStyleCount};}
(async()=>{let b=new Browser('stress-'+targetVer+'-'+engine+'-'+Date.now(),engine==='79'?flags:'');try{let t=await b.tab({source:prep+(targetVer==='027'||targetVer==='027orig'||targetVer==='027r2'?fs.readFileSync(path.join(__dirname,targetVer==='027'?'packed/service/buffer-script.js':targetVer==='027r2'?'../tv027r2/packed/service/buffer-script.js':'../tv027/packed/service/buffer-script.js'),'utf8')+'\n':'')+fs.readFileSync(sources[targetVer],'utf8'),fixture:testFixture});await t.nav('https://epictvparaiphone.top/iphone/');await sleep(650);await t.cmd('Performance.enable');await t.cmd('Emulation.setCPUThrottlingRate',{rate:2});
let geometry=[],normal=[],stress=[];
for(const [w,h] of [[1280,720],[1366,768],[1920,1080],[2560,1440],[3840,2160]]){
 await t.cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await sleep(320);
 for(const section of ports){let nav=await tab(t,section,120);normal.push({...nav,type:'section',section,size:w});await sleep(120);let m=await t.ev('__geo()');geometry.push(m);if(section!=='perfil')normal.push(...(await keySeries(t,section,2,130)).map(x=>({...x,size:w})));else normal.push(...(await keySeries(t,section,0,130)).map(x=>({...x,size:w}))); }
 console.log('GEOMETRY',JSON.stringify({version:targetVer,engine,w,h,rows:geometry.slice(-6),responses:aggregate(normal.filter(x=>x.size===w))}));
}
await t.cmd('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});await sleep(400);
await t.ev('go("pelis");__augment(180)');await sleep(450);
await t.cmd('HeapProfiler.collectGarbage');let begin=await metrics(t);await t.ev('__stressStart();window.__changeTimer=setInterval(__change,120)');let mid=[];
for(let cycle=0;cycle<10;cycle++){for(let section of ports){let nav=await tab(t,section,100);stress.push({...nav,type:'section',section,cycle});stress.push(...(await keySeries(t,section,6,95)).map(x=>({...x,cycle})));}if(cycle===4||cycle===9){let mm=await metrics(t);mid.push({cycle,...mm});console.log('CHECKPOINT',JSON.stringify({version:targetVer,cycle,metrics:mm,agg:aggregate(stress),lastJS:t.errors.length}));}}
await t.ev('clearInterval(__changeTimer)');let timings=await t.ev('__stressStop()');await sleep(300);let beforeGC=await metrics(t);await t.cmd('HeapProfiler.collectGarbage');let end=await metrics(t);
const sections=Object.fromEntries(ports.map(x=>[x,aggregate(stress.filter(s=>s.section===x))]));
const res={version:targetVer,engine,geometry,normal:aggregate(normal),stress:aggregate(stress),bySection:sections,byType:Object.fromEntries(['section','arrow','OK'].map(x=>[x,aggregate(stress.filter(s=>s.type===x))])),firstHalf:aggregate(stress.filter(x=>x.cycle<5)),secondHalf:aggregate(stress.filter(x=>x.cycle>=5)),failedActions:normal.concat(stress).filter(x=>!x.ok),frames:{gaps:summarize(timings.frames),over50:timings.frames.filter(x=>x>50).length,over100:timings.frames.filter(x=>x>100).length,longTasks:summarize(timings.long)},begin,mid,beforeGC,end,jsErrors:t.errors,mutationCycles:await t.ev('__churnIndex'),diag:await t.ev('__epicTV004.snapshot().filter(x=>x.indexOf("Carga de adaptación:")===0||x.indexOf("Entrada real:")===0||x.indexOf("Interfaz TV")===0||x.indexOf("Refinamiento:")===0||x.indexOf("Observador propio:")===0)')};
fs.writeFileSync(path.join(__dirname,'logs','stress-'+targetVer+'-'+engine+'.json'),JSON.stringify(res,null,2));console.log('SUMMARY',JSON.stringify({...res,geometry:undefined,failedActions:res.failedActions.slice(0,12)}));
}finally{b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
