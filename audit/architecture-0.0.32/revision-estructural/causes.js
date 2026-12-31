'use strict';
// Dedicated offline fixture. No change to a released IPK. Counter instrumentation
// is used only in count mode, never for a timing comparison.
const fs=require('fs'),path=require('path'),assert=require('assert'),{Browser}=require('../lite-compat-lab/harness'),{fixture,flags}=require('./fixture-base');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const dir=v=>v==='C01R'?path.join(__dirname,'../root-structure-final/packed/service'):path.join(__dirname,'../root-audit',v,'data/usr/palm/services/com.local.epicplus.tv.lite.compatservice.longplay.bridge');
const instrument=`(()=>{
 const stats={queries:{},observers:[],hits:0,rects:0,styles:0};
 for(const proto of [Document.prototype,Element.prototype]){
   const native=proto.querySelectorAll,kind=proto===Document.prototype?'document':'element';
   proto.querySelectorAll=function(selector){const result=native.apply(this,arguments);if(typeof selector==='string'&&selector.indexOf('.pn-cover')>=0&&selector.indexOf('.canal-logo')>=0&&selector.indexOf('.tt-img')>=0){
    const row=stats.queries[kind]||(stats.queries[kind]={calls:0,nodes:0,max:0});row.calls++;row.nodes+=result.length;row.max=Math.max(row.max,result.length);}
    return result;};
 }
 const nativeMO=window.MutationObserver;
 function MO(cb){
   const rec={id:stats.observers.length,filter:'',calls:0,records:0,targets:0,root:''};stats.observers.push(rec);
   const ob=new nativeMO(function(records,self){rec.calls++;rec.records+=records.length;return cb.call(this,records,self)});
   const observe=ob.observe.bind(ob);
   ob.observe=function(target,options){rec.filter=(options.attributeFilter||[]).join(',');rec.root=target.nodeType===9?'document':target.tagName;rec.targets++;return observe(target,options);};
   return ob;
 } MO.prototype=nativeMO.prototype;window.MutationObserver=MO;
 const nativeRect=Element.prototype.getBoundingClientRect;
 Element.prototype.getBoundingClientRect=function(){stats.rects++;return nativeRect.apply(this,arguments)};
 const nativeHit=Document.prototype.elementFromPoint;
 Document.prototype.elementFromPoint=function(){stats.hits++;return nativeHit.apply(this,arguments)};
 const nativeStyle=window.getComputedStyle;
 window.getComputedStyle=function(){stats.styles++;return nativeStyle.apply(this,arguments)};
 window.__measureSnapshot=()=>JSON.parse(JSON.stringify(stats));
})()`;
async function metrics(t){let x=Object.fromEntries((await t.cmd('Performance.getMetrics')).metrics.map(v=>[v.name,v.value]));return {script:x.ScriptDuration,layout:x.LayoutDuration,task:x.TaskDuration,heap:x.JSHeapUsedSize,nodes:x.Nodes,listeners:x.JSEventListeners};}
const diff=(a,b)=>Object.fromEntries(Object.keys(b).map(k=>[k,b[k]-a[k]]));
async function run(v,size,mode,rep){
 let b=new Browser('root-cause-'+v+'-'+size+'-'+mode+'-'+rep+'-'+Date.now(),flags);
 try {
 const src=fs.readFileSync(path.join(dir(v),'buffer-script.js'),'utf8')+'\n'+fs.readFileSync(path.join(dir(v),'early-script.js'),'utf8');
 const t=await b.tab({source:(mode==='count'?instrument+';\n':'')+src,fixture});
 await t.nav('https://epictvparaiphone.top/iphone/');await sleep(700);
 await t.cmd('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
 await t.cmd('Performance.enable');await t.cmd('Emulation.setCPUThrottlingRate',{rate:2});
 await t.ev("go('inicio');for(let i=gridPelis.children.length;i<"+size+";i++)gridPelis.appendChild(make(20000+i));");
 await sleep(2200);
 const phases=[];
 const diag=()=>t.ev('__epicTV004.snapshot().filter(s=>/^(Carga de adaptación:|Refinamiento:|Interfaz TV|Recursos:|Presupuesto geométrico:|Trabajo medido|Trabajo propio:|Observador propio)/.test(s))');
 const counter=()=>mode==='count'?t.ev('__measureSnapshot()'):null;
 async function phase(name,fn){const before=await metrics(t),c0=await counter(),d0=await diag(),start=Date.now();await fn();const after=await metrics(t),c1=await counter(),d1=await diag();phases.push({name,wall:Date.now()-start,delta:diff(before,after),before:c0,after:c1,diagBefore:d0,diagAfter:d1});}
 await phase('idle',async()=>sleep(1600));
 await phase('hidden-text',async()=>{for(let k=0;k<12;k++){await t.ev("Array.from(gridPelis.querySelectorAll('.pn-n')).slice(0,12).forEach(n=>n.textContent='Etiqueta "+k+"')");await sleep(145)}await sleep(800);});
 await phase('section-switch',async()=>{for(let k=0;k<12;k++){await t.ev("go('"+(k%2?'inicio':'canales')+"')");await sleep(330)}await sleep(1800);});
 await t.ev("go('perfil');let wrap=document.createElement('div');wrap.id='probe-weird';wrap.style.cssText='display:grid;grid-template-columns:repeat(20,88px);gap:3px';for(let i=0;i<"+(size>100?400:20)+";i++){let btn=document.createElement('button');btn.id='audit-focus-'+i;btn.style.height='30px';btn.textContent=i;wrap.appendChild(btn)}document.querySelector('#vista-perfil').appendChild(wrap)");await sleep(1000);
 await phase('focus-fallback',async()=>{await t.ev("document.querySelector('#audit-focus-0').focus()");for(let k=1;k<=8;k++){await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',windowsVirtualKeyCode:39,nativeVirtualKeyCode:39});await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',windowsVirtualKeyCode:39,nativeVirtualKeyCode:39});await sleep(180);assert.equal(await t.ev('document.activeElement.id'),'audit-focus-'+k);}});
 await t.ev("document.querySelector('#probe-weird').remove();go('inicio')");await sleep(650);
 const geom=await t.ev("({section:Array.from(document.querySelectorAll('main>section')).find(x=>!x.hidden).id,visible:Array.from(document.querySelectorAll('#vista-inicio .pn-cover,#vista-inicio .canal-logo')).map(n=>[n.offsetWidth,n.offsetHeight]),hidden:document.querySelector('#vista-pelis').hidden})");
 assert(geom.hidden&&geom.section==='vista-inicio'&&geom.visible.every(x=>x[0]>0&&x[1]>0));
 await t.cmd('HeapProfiler.collectGarbage');
 const out={v,size,mode,rep,phases,geom,errors:t.errors,afterGC:await metrics(t)};
 assert(!t.errors.length,JSON.stringify(t.errors));
 fs.writeFileSync(path.join(__dirname,'logs','cause-'+v+'-'+size+'-'+mode+'-'+rep+'.json'),JSON.stringify(out,null,2));console.log(JSON.stringify({v,size,mode,rep,phase:phases.map(p=>({name:p.name,delta:p.delta,diagAfter:p.diagAfter,observers:p.after&&p.after.observers,queries:p.after&&p.after.queries})),errors:t.errors}));
 } finally {b.close();}
}
(async()=>{for(const [v,size,mode,rep] of JSON.parse(process.argv[2]))await run(v,size,mode,rep);})().catch(e=>{console.error(e);process.exitCode=1});
