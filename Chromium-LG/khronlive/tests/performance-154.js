'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const roots=[path.resolve(process.argv[2]||''),path.resolve(__dirname,'../overlay/ext/tvtools')];
assert(process.argv[2]&&fs.existsSync(path.join(roots[0],'page.js')),'Pass the verified 1.5.3 overlay path');
const read=(root,n)=>fs.readFileSync(path.join(root,n),'utf8');
const load=(root,ctx,...files)=>{for(const n of files)vm.runInContext(read(root,n),ctx);return ctx};
function fetchTest(root){
 let res,counts={attrExec:0,headerReads:0,clonedBytes:0,clones:0,cancels:0};
 const ctx={console,Response,Headers,TextDecoder,TextEncoder,setTimeout,clearTimeout,CustomEvent:class{constructor(type,o){this.type=type;this.detail=o?.detail}},location:{hostname:'example.test',pathname:'/'},performance:{getEntriesByType:()=>[]},localStorage:{getItem:()=>null},navigator:{},document:{listeners:{},addEventListener(n,f){this.listeners[n]=f},dispatchEvent(e){this.listeners[e.type]?.(e)}},fetch:async()=>res,addEventListener(){},countAttr(){counts.attrExec++}};
 ctx.window=ctx;ctx.top=ctx;vm.createContext(ctx);
 vm.runInContext(`const _exec=RegExp.prototype.exec;RegExp.prototype.exec=function(s){if(this.source.includes('[A-Z0-9-]+'))countAttr();return _exec.call(this,s)};`,ctx);
 load(root,ctx,'page.js');
 function response(body,url='https://example.test/stream.m3u8',chunk=512,status=200,type='application/vnd.apple.mpegurl'){
  const bytes=new TextEncoder().encode(body);
  res={status,statusText:'OK',url,type:'cors',redirected:false,headers:{get(k){counts.headerReads++;return k==='content-type'?type:k==='content-length'?String(bytes.length):null}},clone(){counts.clones++;let i=0;return {body:{getReader:()=>({read:async()=>{if(i>=bytes.length)return {done:true};const value=bytes.slice(i,i+chunk);i+=value.byteLength;counts.clonedBytes+=value.byteLength;return {done:false,value}},cancel(){counts.cancels++;return Promise.resolve()}})}}},body:{cancel:()=>Promise.resolve()},text:async()=>body};
  return res;
 }
 function reset(){counts={attrExec:0,headerReads:0,clonedBytes:0,clones:0,cancels:0}}
 return {ctx,response,reset,counts:()=>({...counts}),r:()=>res}
}
async function runFetch(){
 const h=roots.map(fetchTest), outputs=[];
 const master='#EXTM3U\n'+Array.from({length:60},(_,i)=>`#EXT-X-STREAM-INF:BANDWIDTH=${(i+1)*200000},RESOLUTION=1280x720,FRAME-RATE=30,CODECS="avc1.4d401f,mp4a.40.2",X-NOTE="comma,BANDWIDTH=9"\n${i}.m3u8\n`).join('');
 const media='#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:6\n#EXT-X-MEDIA-SEQUENCE:0\n'+Array.from({length:4000},(_,i)=>`#EXTINF:6.0,\nsegment-${i}.ts\n`).join('');
 for(const t of h){
  t.response(master);const text=await (await t.ctx.fetch()).text(),masterCounts=t.counts();assert(text.includes('39.m3u8'));assert(!text.includes('40.m3u8'));
  t.reset();const mediaOriginal=t.response(media);const mr=await t.ctx.fetch();assert.equal(mr,mediaOriginal);assert.equal(await mr.text(),media);
  const mediaCounts=t.counts();t.reset();
  for(let i=0;i<1000;i++){const r=t.response('stub','https://example.test/s'+i+'.ts',512,200,'video/mp2t');assert.equal(await t.ctx.fetch(),r)}
  const segmentCounts=t.counts();t.reset();const r=t.response('stub','https://example.test/a.ts',512,206,'video/mp2t');assert.equal(await t.ctx.fetch(),r);assert.equal(t.counts().headerReads,0);
  outputs.push({output:text,masterCounts,mediaCounts,segmentCounts});
 }
 assert.equal(outputs[0].output,outputs[1].output);assert.deepEqual(outputs.map(x=>x.masterCounts.attrExec),[1200,300]);
 assert.deepEqual(outputs.map(x=>x.mediaCounts.clonedBytes),[114963,512]);
 assert.deepEqual(outputs.map(x=>x.segmentCounts.headerReads),[2000,1000]);
 assert.equal(outputs[1].segmentCounts.clones,0);
 // Chunk splits incl target-duration header split; do not cancel master nor DASH.
 for(const size of [1,7,33,4096,65536]){
  const t=h[1];t.reset();const r=t.response(media,'https://example.test/stream.m3u8',size);assert.equal(await t.ctx.fetch(),r);assert.equal(await r.text(),media);
 }
 // Valid master variants keep identical output; 1.5.5 deliberately returns malformed masters unchanged.
 let count=0;
 for(const tag of ['CODECS="avc1,mp4a"','X="x,BANDWIDTH=9"','BANDWIDTH=1000000,BANDWIDTH=9999999','bad-attr','FRAME-RATE=60','RESOLUTION=3840x2160','BANDWIDTH=0','CODECS="vp09"']){
  for(const band of [0,1000,8000000,9000000]){
   const body='#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH='+band+',RESOLUTION=1280x720,'+tag+'\na.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1280x720\nb.m3u8\n';
   const vals=[];for(const t of h){t.response(body);vals.push(await(await t.ctx.fetch()).text())}const ambiguous=band===0||['BANDWIDTH=1000000,BANDWIDTH=9999999','bad-attr','RESOLUTION=3840x2160','BANDWIDTH=0'].includes(tag);
   if(ambiguous)assert.equal(vals[1],body,tag);else assert.equal(vals[0],vals[1],tag);
   count++;
  }
 }
 // A mixed master/media playlist is invalid: if a media-only header appears first,
 // the optimized path returns the exact original rather than treating it as a valid master.
 const mixed='#EXTM3U\n#EXT-X-TARGETDURATION:6\n#EXT-X-STREAM-INF:BANDWIDTH=12000000,RESOLUTION=1920x1080\nhigh.m3u8\n';
 const mixedResponse=h[1].response(mixed);assert.equal(await h[1].ctx.fetch(),mixedResponse);
 // 200 responses with opaque names are detected by MIME; true non-manifest/206 never clone.
 const opaque=h[1].response(media,'https://example.test/opaque',512,200,'application/vnd.apple.mpegurl');
 assert.equal(await h[1].ctx.fetch(),opaque);assert.equal(await opaque.text(),media);
 // Exercise real DASH selection logic with an isolated DOM fixture (not a browser XML parser).
 const dashResults=[];
 for(const t of h){
  const rep=(id,bw,w,h,fps)=>({id,attrs:{id,bandwidth:String(bw),width:String(w),height:String(h),frameRate:String(fps),codecs:'avc1.4d401f'},getAttribute(k){return this.attrs[k]||null},hasAttribute(k){return Object.hasOwn(this.attrs,k)}});
  let reps=[rep('high',12000000,1920,1080,60),rep('medium',5000000,1280,720,30),rep('low',3000000,640,360,30)];
  const set={getAttribute:k=>k==='contentType'?'video':null,getElementsByTagNameNS:()=>reps,removeChild(x){reps=reps.filter(v=>v!==x)}};
  reps.forEach(x=>x.parentNode=set);
  const doc={getElementsByTagName:()=>[],getElementsByTagNameNS:()=>[set]};
  t.ctx.DOMParser=class{parseFromString(){return doc}};t.ctx.XMLSerializer=class{serializeToString(){return '<MPD>'+reps.map(x=>x.id).join(',')+'</MPD>'}};
  t.response('<MPD>fixture</MPD>','https://example.test/master.mpd',512,200,'application/dash+xml');
  dashResults.push(await(await t.ctx.fetch()).text());
 }
 assert.deepEqual(dashResults,['<MPD>medium,low</MPD>','<MPD>medium,low</MPD>']);
 console.log(JSON.stringify({scenario:'HLS + segment responses' ,master:outputs.map(x=>x.masterCounts),media:outputs.map(x=>x.mediaCounts),segments:outputs.map(x=>x.segmentCounts),validatedMasters:count}));
}
function bridgeTest(root){
 let calls=0,listener;
 const video={tagName:'VIDEO',paused:false,videoWidth:1280,videoHeight:720,buffered:{length:0},getVideoPlaybackQuality:()=>null,muted:false,error:{code:4},readyState:0,currentTime:0,volume:1,duration:20};
 const mk=(videos=[],audios=[],frames=[])=>({querySelectorAll:s=>{calls++;return s==='video'?videos:s==='audio'?audios:s==='iframe'?frames:[]},addEventListener(){},dispatchEvent(){},visibilityState:'visible'});
 const frames=Array.from({length:20},()=>({contentDocument:mk()})),doc=mk([video],[],frames);
 const ctx=vm.createContext({document:doc,window:{},location:{hostname:'example.test'},navigator:{},performance:{getEntriesByType:()=>[]},localStorage:{},chrome:{runtime:{onMessage:{addListener:f=>listener=f}},storage:{onChanged:{addListener(){}}}},tvLoad:()=>new Promise(()=>{}),crypto:webcrypto,KLVodRetry:{inspect:()=>({src:'https://example.test/vod.m3u8'}),source:()=> 'https://example.test/vod.m3u8',rangeError:()=>true}});
 load(root,ctx,'bridge.js');
 const request=type=>{let reply;listener({type},null,r=>reply=r);return reply};
 const out={};let result=request('khronlive-discard-probe');assert.equal(result.paused,false);out.playingProbe=calls;calls=0;
 video.paused=true;result=request('khronlive-discard-probe');assert.equal(result.paused,true);out.pausedProbe=calls;calls=0;
 result=request('khronlive-stats');assert(result.corsTicket);out.diagnostic=calls;calls=0;
 frames.unshift({contentDocument:null});result=request('khronlive-discard-probe');assert.equal(result.paused,false);out.unknownProbe=calls;return out;
}
async function viewTest(root){
 let now=100000,timers=new Map(),seq=0,events={},classes=new Set(),rects=0,styles=0,screenReads=0,worker=0;
 const v=(big)=>({tagName:'VIDEO',isConnected:true,paused:false,ended:false,error:null,seeking:false,currentSrc:'blob:test',currentTime:10,duration:Infinity,readyState:4,getBoundingClientRect(){rects++;return {left:0,top:0,right:big?1920:100,bottom:big?1080:50,width:big?1920:100,height:big?1080:50}},getVideoPlaybackQuality:()=>({totalVideoFrames:1}),seekable:{length:0}});
 const video=v(true),small=Array.from({length:49},()=>v(false));
 const doc={visibilityState:'visible',fullscreenElement:null,documentElement:{classList:{toggle(n,on){if(on)classes.add(n);else classes.delete(n)}}},querySelectorAll:()=>[...small,video],addEventListener(n,f){(events[n]??=[]).push(f)}};
 const win={innerWidth:1920,innerHeight:1080,addEventListener(n,f){(events[n]??=[]).push(f)}};win.top=win;
 const ctx=vm.createContext({document:doc,window:win,screen:{get width(){screenReads++;return 1920},get height(){screenReads++;return 1080}},navigator:{onLine:true},getComputedStyle:()=>{styles++;return {visibility:'visible'}},chrome:{runtime:{sendMessage:async()=>{worker++;return {fullscreen:false}}}},IntersectionObserver:class{constructor(f){this.f=f}observe(){this.f([{isIntersecting:true,intersectionRatio:1}])}disconnect(){}},Date:class extends Date{static now(){return now}},setTimeout(f,d){timers.set(++seq,{f,at:now+d});return seq},clearTimeout(i){timers.delete(i)}});
 load(root,ctx,'live-policy.js','live-view.js');
 const tick=async d=>{let end=now+d;for(;;){let x=[...timers].sort((a,b)=>a[1].at-b[1].at).find(([,e])=>e.at<=end);if(!x)break;timers.delete(x[0]);now=x[1].at;x[1].f();await Promise.resolve();}now=end};
 ctx.KLView.configure({immersive:true,pageDark:false,autoRecovery:false,autoHidePointer:true});await Promise.resolve();await Promise.resolve();
 let out={selectionRects:rects,selectionStyles:styles};screenReads=0;
 for(let i=0;i<1000;i++){now++;for(const f of events.pointermove||[])f({type:'pointermove',target:video,isTrusted:true})}
 out.screenReadsDuringMoves=screenReads;assert(!classes.has('kl-pointer-hidden-040'));
 await tick(3999);assert(!classes.has('kl-pointer-hidden-040'));await tick(1);assert(classes.has('kl-pointer-hidden-040'));
 for(const f of events.pointermove||[])f({type:'pointermove',target:video,isTrusted:true});assert(!classes.has('kl-pointer-hidden-040'));
 out.workerMessages=worker;return out;
}
function memoryTest(){
 const cs=roots.map(root=>{const ctx=vm.createContext({});load(root,ctx,'memory.js');vm.runInContext('var comparisons=0;const native=Array.prototype.sort;Array.prototype.sort=function(fn){return native.call(this,(a,b)=>{comparisons++;return fn(a,b)})}',ctx);return ctx});
 let state=12345;const rnd=()=>((state=(state*1664525+1013904223)>>>0)/4294967296), now=1e9;
 const compare=(tabs,cfg,p,newId)=>{const run=ctx=>vm.runInContext('JSON.stringify(liveCandidates('+JSON.stringify(tabs)+','+JSON.stringify(cfg)+','+now+','+JSON.stringify(p)+','+newId+').map(t=>t.id))',ctx);assert.equal(run(cs[0]),run(cs[1]))}
 // Normal RAM and 50 idle but not yet old-enough tabs: force sort in original, zero actionable candidates.
 const tabs=Array.from({length:50},(_,i)=>({id:i,lastAccessed:now-60001-Math.floor(rnd()*50000)}));
 compare(tabs,{discard:{minutes:15,onLowMemory:true},tabLimit:0},'normal',-1);
 const normal=cs.map(ctx=>vm.runInContext('comparisons',ctx));assert.equal(normal[1],0);
 for(let i=0;i<5000;i++){
  const tabs=Array.from({length:Math.floor(rnd()*30)},(_,j)=>({id:j,lastAccessed:rnd()<.1?null:now-Math.floor(rnd()*2000000),active:rnd()<.1,pinned:rnd()<.1,audible:rnd()<.1,discarded:rnd()<.15,autoDiscardable:rnd()>.1}));
  compare(tabs,{discard:{minutes:[0,5,15,30][Math.floor(rnd()*4)],onLowMemory:rnd()<.5},tabLimit:[0,2,3,5][Math.floor(rnd()*4)]},['normal','watch','low','critical','unknown'][Math.floor(rnd()*5)],Math.floor(rnd()*30));
 }
 return {normalComparisons:normal,randomEquivalent:5000};
}
async function screenScenario(root){
 const ev={addListener(){}},chrome={runtime:{getURL:n=>n,onStartup:ev,onMessage:ev,sendNativeMessage:async(_,x)=>{native.push(x.keepScreenOn);have=x.keepScreenOn;return x}},storage:{local:{get:async()=>({}),set:async()=>{}},session:{},onChanged:ev},windows:{getAll:async()=>[{focused:true}],onFocusChanged:ev},tabs:{onCreated:ev},alarms:{create(){},onAlarm:ev},declarativeNetRequest:{updateDynamicRules:async()=>{}}};
 let have=false,native=[],checks=0,held=false,release;
 const ctx=vm.createContext({chrome,console,URL,Date,setTimeout,clearTimeout,fetch:async(url)=>({json:async()=>{
  if(url!=='keepscreen.json')return {};
  checks++;
  if(held){held=false;await new Promise(r=>release=r)}
  return {keepScreenOn:have};
 }}),importScripts(...files){for(const f of files)vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx)}});
 vm.runInContext(fs.readFileSync(path.join(root,'bg.js'),'utf8'),ctx);
 await new Promise(r=>setImmediate(r));await ctx.syncChain;
 checks=0;held=true;let p=ctx.syncScreenSaver({screenSaver:'off'});await new Promise(r=>setImmediate(r));assert.equal(typeof release,'function');
 let last;
 // Simulated burst of focus/settings/alarm checks while a single read is blocked.
 for(let i=0;i<1000;i++)last=ctx.syncScreenSaver({screenSaver:i%2===0?'off':'auto'});
 assert.equal(checks,1);release();await p;await last;await new Promise(r=>setImmediate(r));assert.equal(have,false);
 assert.equal(native[0],true);assert.equal(native.at(-1),false);return {checks,nativeActions:native.length};
}

(async()=>{await runFetch();const b=roots.map(bridgeTest);assert.deepEqual(b,[{playingProbe:63,pausedProbe:63,diagnostic:126,unknownProbe:63},{playingProbe:1,pausedProbe:63,diagnostic:63,unknownProbe:3}]);console.log(JSON.stringify({scenario:'media DOM traversal',before:b[0],after:b[1]}));let v=[];for(const root of roots)v.push(await viewTest(root));assert.deepEqual(v,[{selectionRects:51,selectionStyles:51,screenReadsDuringMoves:4000,workerMessages:1},{selectionRects:50,selectionStyles:1,screenReadsDuringMoves:0,workerMessages:1}]);console.log(JSON.stringify({scenario:'view selection and pointer',before:v[0],after:v[1]}));console.log(JSON.stringify({scenario:'memory candidate ordering',...memoryTest()}));const screen=[];for(const root of roots)screen.push(await screenScenario(root));assert.deepEqual(screen,[{checks:1001,nativeActions:1000},{checks:2,nativeActions:2}]);console.log(JSON.stringify({scenario:'screen saver stress',before:screen[0],after:screen[1]}));})().catch(e=>{console.error(e);process.exit(1)});
