"use strict";
const vm=require("vm"),fs=require("fs"),path=require("path"),assert=require("node:assert/strict"),{webcrypto}=require("crypto");
const root=path.resolve(__dirname,"../overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(root,f),"utf8"),load=(c,...files)=>{for(const f of files)vm.runInContext(read(f),c);return c};
const report=(case_,data)=>console.log(JSON.stringify({case:case_,...data}));
async function page(){
 const base='#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=12000000,RESOLUTION=1920x1080\nworking-high.m3u8\n';
 let body;
 class XHR{constructor(){this.responseType="arraybuffer";this.readyState=4;this.status=200;this.responseURL="https://example.test/x.m3u8";}open(){}getResponseHeader(){return 'application/vnd.apple.mpegurl'}get response(){return body}get responseText(){if(this.responseType==='arraybuffer')throw Error('InvalidStateError');return new TextDecoder().decode(body)}}
 const c={Response,Headers,TextDecoder,TextEncoder,XMLHttpRequest:XHR,CustomEvent:class{constructor(type,o){this.type=type;this.detail=o?.detail}},location:{hostname:'example.test',pathname:'/'},performance:{getEntriesByType:()=>[]},localStorage:{getItem:()=>null},navigator:{},document:{addEventListener(){},dispatchEvent(){}},addEventListener(){},setTimeout,clearTimeout,fetch:async()=>new Response(body,{status:200,headers:{"content-type":"application/vnd.apple.mpegurl"}})};
 c.window=c;c.top=c;load(vm.createContext(c),'page.js');
 const enc=new TextEncoder(),dec=new TextDecoder();
 for(const [label,tag] of [["missing-bandwidth","RESOLUTION=640x360"],["duplicate-bandwidth","BANDWIDTH=9000000,BANDWIDTH=1,RESOLUTION=640x360"],["malformed-attributes","BANDWIDTH=1000000,INVALID"]]){
  const original=base+'#EXT-X-STREAM-INF:'+tag+'\nbroken-low.m3u8\n';body=enc.encode(original).buffer;
  const out=await (await c.fetch()).text();assert.equal(out,original);report('HLS '+label,{originalPreserved:true});
 }
 const good=base+'#EXT-X-STREAM-INF:BANDWIDTH=3000000,RESOLUTION=640x360\nlow.m3u8\n';
 body=enc.encode(good).buffer;const goodX=new c.XMLHttpRequest();goodX.open("GET","https://example.test/x.m3u8");
 assert(!dec.decode(goodX.response).includes('working-high'));assert(dec.decode(goodX.response).includes('low.m3u8'));
 for(const attrs of ['BANDWIDTH=0','BANDWIDTH="1000000"','BANDWIDTH=1000000,RESOLUTION=0x360','BANDWIDTH=1000000,FRAME-RATE=bad','BANDWIDTH=1000000,']){
  const malformed=base+'#EXT-X-STREAM-INF:'+attrs+'\nlow.m3u8\n';body=enc.encode(malformed).buffer;assert.equal(await(await c.fetch()).text(),malformed);
 }
 const valid=base+'#EXT-X-STREAM-INF:BANDWIDTH=3000000,RESOLUTION=640x360\nlow.m3u8\n# invalid UTF8: ';
 const bytes=Buffer.concat([Buffer.from(valid),Buffer.from([0xff,0x0a])]);body=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 const x=new c.XMLHttpRequest();x.open("GET","https://example.test/x.m3u8");
 const xout=new Uint8Array(x.response),fout=new Uint8Array(await(await c.fetch()).arrayBuffer());
 assert(Buffer.from(fout).equals(bytes));assert(Buffer.from(xout).equals(bytes));
 report('XHR invalid UTF-8',{fetchPreservesOriginal:Buffer.from(fout).equals(bytes),xhrPreservesOriginal:Buffer.from(xout).equals(bytes),xhrReplacementCharacter:dec.decode(xout).includes('\ufffd')});
}
function settings(){
 const c=load(vm.createContext({}),"settings.js","backup.js");
 let s=c.tvNormalizeSettings({settingsVersion:8,desktopSites:["EXAMPLE.TEST"]});
 assert.equal(c.tvEffective(s,true,"example.test",false,false).ua,null);assert.equal(s.desktopSites[0],"example.test");
 report("Host uppercase import",{stored:s.desktopSites[0],effectiveIphone:!!c.tvEffective(s,true,"example.test",false,false).ua});
 s=c.tvNormalizeSettings({settingsVersion:8,disabledSites:["example.test"],desktopSites:["example.test"]});
 assert.equal(c.tvEffective(s,true,"video.example.test",false,false).enabled,false);
 assert.equal(c.tvHostMatch("video.example.test",s.disabledSites,true),"example.test");
 report("Popup inherited host exception",{effectiveLimits:c.tvEffective(s,true,"video.example.test",false,false).enabled,inherited:c.tvHostMatch("video.example.test",s.desktopSites,true)});
 s=c.tvNormalizeSettings({settingsVersion:8,disabledSites:Array.from({length:200},(_,i)=>"site"+i+".test")});
 s=c.tvApplyChange(s,{kind:"site",key:"disabledSites",host:"new.test",add:true});
 const backup=JSON.parse(c.klBackupExport(s));assert.equal(s.disabledSites.length,201);assert.equal(backup.settings.disabledSites.length,201);assert.equal(c.klBackupImport(JSON.stringify(backup),c.TV_DEFAULTS).settings.disabledSites.length,201);
 report("Backup silent omission",{savedEntries:s.disabledSites.length,exportedList:Object.hasOwn(backup.settings,"disabledSites")});
}
function view(){
 let events={},timers=new Map(),seq=0;
 const video=(name,size)=>({name,tagName:"VIDEO",isConnected:true,paused:false,ended:false,error:null,seeking:false,currentSrc:"blob:"+name,currentTime:10,duration:Infinity,readyState:4,getBoundingClientRect:()=>({left:0,top:0,right:size,bottom:size/1.7778,width:size,height:size/1.7778})});
 const a=video("A",1920),b=video("B",1600),doc={visibilityState:'visible',fullscreenElement:null,documentElement:{classList:{toggle(){}}},querySelectorAll:()=>[a,b],addEventListener(n,f){(events[n]??=[]).push(f)}},win={innerWidth:1920,innerHeight:1080,addEventListener(n,f){(events[n]??=[]).push(f)}};win.top=win;
 const c=load(vm.createContext({document:doc,window:win,screen:{width:1920,height:1080},getComputedStyle:()=>({visibility:"visible"}),chrome:{runtime:{sendMessage:async()=>({fullscreen:true})}},IntersectionObserver:class{constructor(f){this.f=f}observe(){this.f([{isIntersecting:true,intersectionRatio:1}])}disconnect(){}},Date,setTimeout(f,d){timers.set(++seq,{f,d});return seq},clearTimeout(i){timers.delete(i)}}),"live-policy.js","live-view.js");
 c.KLView.configure({immersive:true,pageDark:false,autoRecovery:true,autoHidePointer:true});assert.equal(c.KLView.visibleVideo(),a);
 a.paused=true;for(const f of events.pause)f({type:'pause',target:a,isTrusted:true});assert.equal(c.KLView.visibleVideo(),b);assert(timers.size>0);
 report("Second playing video after initial pauses",{firstPaused:a.paused,secondPaused:b.paused,activeVideo:c.KLView.visibleVideo()?.name,timers:timers.size});
}
function shadow(){
 let listener;
 const v={paused:false};const shadowRoot={querySelectorAll:s=>s==="video"?[v]:[]};
 const host={shadowRoot};const doc={firstElementChild:host,querySelectorAll:()=>[],addEventListener(){},dispatchEvent(){},visibilityState:"visible"};host.parentNode=doc;
 load(vm.createContext({document:doc,window:{},location:{hostname:"example.test"},navigator:{},performance:{getEntriesByType:()=>[]},localStorage:{},chrome:{runtime:{onMessage:{addListener:f=>listener=f}},storage:{onChanged:{addListener(){}}}},tvLoad:()=>new Promise(()=>{})}),"bridge.js");
 const probe=()=>{let reply;listener({type:"khronlive-discard-probe"},null,r=>reply=r);return reply;};
 assert.equal(probe().paused,false);v.paused=true;assert.equal(probe().paused,true);
 // Nested open roots and frames, then unknown/oversized light DOM.
 const inner={shadowRoot:{querySelectorAll:s=>s==="video"?[v]:[]},parentNode:shadowRoot};
 shadowRoot.firstElementChild=inner;shadowRoot.querySelectorAll=()=>[];v.paused=false;assert.equal(probe().paused,false);
 doc.firstElementChild=null;assert.equal(probe(),null);
 let prev;for(let i=0;i<12001;i++){const node={parentNode:doc};if(prev)prev.nextElementSibling=node;else doc.firstElementChild=node;prev=node;}
 assert.equal(probe().paused,false);
 report("Open shadow DOM playback and traversal bound",{playingProtected:true,pausedEligible:true,emptyNoVideo:true,oversizeProtected:true});
}
async function diagnostic(){
 const elements={};for(const id of ["corsTrial","corsRetry","statsout","stats"])elements[id]={disabled:false,hidden:false,textContent:"",addEventListener(n,f){this[n]=f},focus(){}};
 let timers=new Map(),seq=0,aborted=false,hangQuery=false,hangStats=false;
 const ctx=vm.createContext({document:{getElementById:id=>elements[id],activeElement:elements.stats},chrome:{runtime:{getURL:n=>n},tabs:{query:async()=>hangQuery?new Promise(()=>{}):[{id:1}],sendMessage:async()=>hangStats?new Promise(()=>{}):null}},fetch:(_,o)=>{o.signal.addEventListener("abort",()=>aborted=true);return new Promise(()=>{});},AbortController,Date,setTimeout(f,d){timers.set(++seq,{f,d});return seq;},clearTimeout:id=>timers.delete(id)});
 const wait=()=>new Promise(r=>setImmediate(r)),advance=async expected=>{await wait();const [id,t]=[...timers][0];assert.equal(t.d,expected);timers.delete(id);t.f();await wait();};
 load(ctx,"memory.js","diagnostics.js");let p=elements.stats.click();await advance(1500);await p;assert.equal(elements.stats.disabled,false);assert(aborted);assert.match(elements.statsout.textContent,/Memoria no disponible/);
 hangQuery=true;p=elements.stats.click();await advance(1500);await p;assert.equal(elements.stats.disabled,false);assert.match(elements.statsout.textContent,/Diagnóstico no disponible/);
 hangQuery=false;hangStats=true;p=elements.stats.click();await advance(1500);await advance(2000);await p;assert.equal(elements.stats.disabled,false);
 assert.equal(timers.size,0);report("Diagnostic stalled RAM, tab query and media response",{buttonRecovered:true,abort:true});
}
async function popup(){
 const els={};const element=id=>els[id]??={hidden:false,disabled:false,textContent:"",classList:{add(){}},focus(){}};
 const doc={getElementById:element,querySelector:()=>null};let changed,current={settingsVersion:8,desktopSites:["EXAMPLE.TEST"],disabledSites:["example.test"]},calls=[];
 const c=load(vm.createContext({document:doc,window:{},URL,chrome:{tabs:{query:async()=>[{id:1,url:"https://video.example.test/"}]},runtime:{},storage:{local:{get:async()=>({settings:current})},onChanged:{addListener:f=>changed=f}}},tvRender(){},tvStatusText:()=>"",tvCommitUI:(_,change)=>calls.push(change),tvSettingsStatus:()=>null}),"settings.js","popup.js");
 await new Promise(r=>setImmediate(r));assert.equal(els.sitebtn.disabled,true);assert.equal(els.sitebtn.onclick,null);assert.match(els.sitesub.textContent,/example.test/);assert.equal(els.uabtn.disabled,true);assert.equal(els.uabtn.onclick,null);assert.match(els.uasub.textContent,/example.test/);
 current={settingsVersion:8,desktopSites:["video.example.test"],disabledSites:["video.example.test"]};changed({settings:{newValue:current}},"local");assert.equal(els.sitebtn.disabled,false);assert.equal(els.uabtn.disabled,false);els.sitebtn.onclick();els.uabtn.onclick();assert.equal(calls.length,2);assert(calls.every(x=>x.add===false&&x.host==="video.example.test"));
 current={settingsVersion:8};changed({settings:{newValue:current}},"local");assert.equal(els.sitebtn.disabled,false);assert.match(els.sitesub.textContent,/activos/);assert.equal(els.uabtn.disabled,false);
 report("Actual popup inherited exceptions",{disabledInherited:true,exactEditable:true,restored:true});
}
(async()=>{await page();settings();view();shadow();await diagnostic();await popup()})().catch(e=>{console.error(e);process.exit(1)});
