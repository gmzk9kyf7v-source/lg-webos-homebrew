const assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),vm=require("vm"),{webcrypto}=require("node:crypto");
const base=path.join(__dirname,"../overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(base,f),"utf8");
let videos=[],audios=[],listeners=[],qReads=0,rangeReads=0,requests=[],responses=new Map(),onFetch=null;
const vod="#EXTM3U\n#EXT-X-VERSION:4\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXTINF:20,\n#EXT-X-BYTERANGE:2000@0\nstream.ts\n#EXT-X-ENDLIST\n";
function response(url,body=vod,opt={}){
  return {ok:true,status:200,type:"cors",redirected:false,url,headers:{get:n=>n==="content-type"?"application/vnd.apple.mpegurl":null},
    body:new Response(body).body,...opt};
}
async function mockFetch(url,opt){
  requests.push(url);assert.equal(opt.mode,"cors");assert.equal(opt.credentials,"omit");assert.equal(opt.redirect,"error");
  assert.equal(opt.cache,"no-store");assert(!("headers" in opt));assert(opt.signal);
  if(onFetch)onFetch();
  let r=responses.get(url);if(r instanceof Error)throw r;
  return r||response(url);
}
const events={},winEvents={};
const doc={visibilityState:"visible",defaultView:{innerWidth:1920,innerHeight:1080,getComputedStyle:v=>v.style||{visibility:"visible",display:"block",opacity:"1"}},addEventListener(n,f){events[n]=f},removeEventListener(n,f){if(events[n]===f)delete events[n]},dispatchEvent(){},querySelectorAll:s=>s==="video"?videos:s==="audio"?audios:[]};
const win={addEventListener(n,f){winEvents[n]=f},removeEventListener(n,f){if(winEvents[n]===f)delete winEvents[n]}};win.top=win;
const ctx=vm.createContext({document:doc,window:win,navigator:{onLine:true},location:{hostname:"test.invalid",origin:"https://test.invalid"},performance:{getEntriesByType:()=>[]},
chrome:{runtime:{id:"test-extension",getURL:n=>"chrome-extension://test-extension/"+n,onMessage:{addListener:f=>listeners.push(f)}},storage:{onChanged:{addListener(){}}}},
URL,crypto:webcrypto,fetch:mockFetch,AbortController,TextDecoder,setTimeout,clearTimeout,localStorage:{getItem(){return null},setItem(){}},CustomEvent:class{},
tvLoad:()=>new Promise(()=>{})});
for(const f of ["vod-retry.js","bridge.js"])vm.runInContext(read(f),ctx);
const src="https://media.example.test/vod.m3u8";
const exact="Range requests are not allowed for cross-origin content";
function video(over={}){
  const attributes=new Map([["src",src]]);
  return {tagName:"VIDEO",isConnected:true,ownerDocument:doc,paused:true,ended:false,seeking:false,
    srcObject:null,mediaKeys:null,duration:20,currentTime:0,currentSrc:src,src,
    error:{code:4,message:exact},readyState:1,networkState:3,videoWidth:480,videoHeight:270,muted:false,volume:1,audioTracks:{length:1},loads:0,
    hasAttribute:n=>attributes.has(n),setAttribute:(n,val)=>attributes.set(n,val),removeAttribute:n=>attributes.delete(n),getAttribute:n=>attributes.get(n)||null,
    querySelectorAll:()=>[],getBoundingClientRect:()=>({left:0,top:0,width:480,height:270}),
    get buffered(){rangeReads++;return {length:0}},getVideoPlaybackQuality(){qReads++;return {totalVideoFrames:0,droppedVideoFrames:0}},
    load(){this.loads++},...over};
}
const popup={id:"test-extension",url:"chrome-extension://test-extension/popup.html"};
function msg(m,sender=popup){let result;listeners[0](m,sender,r=>result=r);return result;}
const stats=()=>msg({type:"khronlive-stats"});
function attempt(ticket,sender=popup){
 return new Promise(resolve=>listeners[0]({type:"khronlive-vod-cors",ticket},sender,resolve));
}
(async()=>{
let v=video();videos=[v];let s=stats();assert.equal(s.rangeOriginError,true);assert.match(s.corsTicket,/^[0-9a-f]{32}$/);assert(!JSON.stringify(s).includes(src));assert.equal(s.volume,100);
assert.equal(requests.length,0);
assert.equal((await attempt(s.corsTicket,{id:"other-extension"})).started,false);
assert.equal((await attempt(s.corsTicket)).started,true);assert.equal(v.loads,1);assert.equal(v.getAttribute("crossorigin"),"anonymous");assert.equal(v.src,src);assert.equal(v.currentSrc,src);assert.equal((await attempt(s.corsTicket)).started,false);assert.equal(stats().corsTicket,null);
// A failed video hidden/offscreen cannot become a recovery target.
for(const over of [
 {style:{visibility:"hidden",display:"block",opacity:"1"}},
 {style:{visibility:"visible",display:"block",opacity:"0"}},
 {getBoundingClientRect:()=>({left:2500,top:1500,width:480,height:270})},
 {getBoundingClientRect:()=>({left:1850,top:0,width:480,height:270})}
]){v=video(over);videos=[v];assert.equal(stats().corsTicket,null);assert.equal(v.loads,0);}
v=video();videos=[v];audios=[{paused:false}];assert.equal(stats().corsTicket,null);
audios=[];s=stats();audios=[{paused:false}];assert.equal((await attempt(s.corsTicket)).started,false);assert.equal(v.loads,0);audios=[];
v=video();videos=[v];s=stats();onFetch=()=>{doc.visibilityState="hidden";events.visibilitychange()};assert.equal((await attempt(s.corsTicket)).started,false);assert.equal(v.loads,0);assert(!events.visibilitychange);assert(!winEvents.pagehide);doc.visibilityState="visible";onFetch=null;
for(const over of [
 {duration:Infinity},{duration:NaN},{error:null},{paused:false},{ended:true},{seeking:true},{currentTime:3},
 {mediaKeys:{}},{srcObject:{}},{currentSrc:"blob:sample",src:"blob:sample"},{currentSrc:"file:///video.m3u8",src:"file:///video.m3u8"},{currentSrc:"https://name:password@media.example.test/vod.m3u8",src:"https://name:password@media.example.test/vod.m3u8"},
 {error:{code:2,message:"other network"}},{error:{code:3,message:"unrelated"},currentSrc:"https://media.example.test/a.mp4",src:"https://media.example.test/a.mp4"},
 {getBoundingClientRect:()=>({width:40,height:30})},{ownerDocument:{visibilityState:"hidden"}},
 {src:"https://media.example.test/different.m3u8"},
]){
  v=video(over);videos=[v];assert.equal(stats().corsTicket,null,JSON.stringify(over));assert.equal(v.loads,0);
}
v=video();v.setAttribute("crossorigin","use-credentials");videos=[v];assert.equal(stats().corsReason,"existing-cors");
v=video({error:{code:4,message:"generic unsupported source"}});videos=[v];assert.equal(typeof stats().corsTicket,"string");
v=video();videos=[v,video()];assert.equal(stats().corsReason,"ambiguous");
videos=[v,video({paused:false,error:null})];assert.equal(stats().corsTicket,null);
v=video();videos=[v];s=stats();v.src=v.currentSrc="https://media.example.test/other.m3u8";assert.equal((await attempt(s.corsTicket)).started,false);assert.equal(v.loads,0);
v=video();videos=[v];s=stats();assert.equal((await attempt("wrong")).started,false);assert.equal((await attempt(s.corsTicket)).started,false);assert.equal(v.loads,0);
v=video();videos=[v];s=stats();videos.push(video({paused:false,error:null}));assert.equal((await attempt(s.corsTicket)).started,false);
v=video();videos=[v];s=stats();assert.equal((await attempt(s.corsTicket,{...popup,tab:{id:5}})).started,false);assert.equal(v.loads,0);
// Exact screenshot: HAVE_NOTHING, NETWORK_NO_SOURCE, 0x0, error 4, missing duration/currentSrc.
function early(){return video({readyState:0,networkState:3,duration:NaN,currentSrc:"",videoWidth:0,videoHeight:0,error:{code:4,message:"source not supported"}});}
v=early();videos=[v];requests=[];s=stats();assert.equal(s.durationKind,"unknown");assert(s.corsTicket);assert.equal(requests.length,0);
assert.equal((await attempt(s.corsTicket)).started,true);assert.equal(v.loads,1);assert.deepEqual(requests,[src]);assert.equal(v.currentSrc,"");assert.equal(v.src,src);
v=early();v.duration=20;videos=[v];assert(stats().corsTicket);assert.equal((await attempt(stats().corsTicket)).started,true);
v=early();v.removeAttribute("src");videos=[v];assert.equal(stats().corsReason,"ambiguous");
v=early();v.removeAttribute("src");v.querySelectorAll=()=>[{src,getAttribute:()=>"vod.m3u8"}];videos=[v];s=stats();assert(s.corsTicket);assert.equal((await attempt(s.corsTicket)).started,true);
v=early();videos=[video({error:null,videoWidth:0,videoHeight:0}),v];assert(stats().corsTicket);
// Require permission and finalized, unencrypted media even with finite duration.
async function reject(body,opt,reason){
 v=early();videos=[v];requests=[];responses=new Map([[src,response(src,body,opt)]]);
 let result=await attempt(stats().corsTicket);assert.equal(result.started,false);assert.equal(result.reason,reason);assert.equal(v.loads,0);assert(!v.hasAttribute("crossorigin"));
}
await reject(vod,{type:"opaque"},"cors");
await reject(vod,{type:"basic"},"cors");
await reject(vod,{redirected:true},"cors");
await reject(vod,{status:206},"cors");
await reject(vod.replace("#EXT-X-ENDLIST",""),{},"not-vod");
await reject(vod.replace("TYPE:VOD","TYPE:EVENT"),{},"not-vod");
await reject(vod.replace("#EXTINF","#EXT-X-KEY:METHOD=AES-128,URI=\"key\"\n#EXTINF"),{},"protected");
await reject("x".repeat(262145),{},"limit");
await reject("not a manifest",{},"not-playlist");
await reject(vod.replace("#EXT-X-ENDLIST","#EXT-X-ENDLIST\nextra.ts"),{},"not-playlist");
await reject(vod.replace("#EXTINF:20,","#EXTINF:20,\n#EXTINF:20,"),{},"not-playlist");
await reject(vod.replace("stream.ts",""),{},"not-playlist");
await reject(vod.replace("stream.ts","stream.ts\nextra.ts"),{},"not-playlist");
// Cancelling an over-limit reader must not await a potentially never settling tee.
let cancelled=0;
v=early();videos=[v];responses=new Map([[src,response(src,vod,{body:{getReader:()=>({read:async()=>({done:false,value:new Uint8Array(262145)}),cancel:()=>{cancelled++;return new Promise(()=>{})}})}})]]);
let bounded=await Promise.race([attempt(stats().corsTicket),new Promise(resolve=>setTimeout(()=>resolve({reason:"hung"}),100))]);
assert.equal(bounded.reason,"limit");assert.equal(cancelled,1);assert.equal(v.loads,0);
const alreadyAborted=new AbortController();alreadyAborted.abort();requests=[];
assert.equal((await ctx.KLVodRetry.verify(src,alreadyAborted.signal)).reason,"changed");assert.equal(requests.length,0);
await reject(vod,{headers:{get:()=>"text/html"}},"not-playlist");
v=early();videos=[v];responses=new Map([[src,new Error("secret URL or browser CORS error")]]);s=await attempt(stats().corsTicket);assert.equal(s.reason,"cors");assert(!JSON.stringify(s).includes("secret"));assert.equal(v.loads,0);
// A master may contain separate audio and video; all referenced playlists must be VOD.
const master="#EXTM3U\n#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID=\"audio\",NAME=\"Español, audio\",URI=\"es.m3u8\"\n#EXT-X-STREAM-INF:BANDWIDTH=200000,AUDIO=\"audio\"\nv.m3u8\n";
const audio=new URL("es.m3u8",src).href,vid=new URL("v.m3u8",src).href;
v=early();videos=[v];requests=[];responses=new Map([[src,response(src,master)]]);assert.equal((await attempt(stats().corsTicket)).started,true);assert.deepEqual(requests,[src,audio,vid]);assert.equal(v.loads,1);
v=early();videos=[v];responses=new Map([[src,response(src,master)],[audio,response(audio,vod.replace("#EXT-X-ENDLIST",""))]]);assert.equal((await attempt(stats().corsTicket)).reason,"not-vod");assert.equal(v.loads,0);
v=early();videos=[v];responses=new Map([[src,response(src,master.replace("es.m3u8","https://other.invalid/es.m3u8"))]]);requests=[];assert.equal((await attempt(stats().corsTicket)).reason,"not-playlist");assert.deepEqual(requests,[src]);assert.equal(v.loads,0);
v=early();videos=[v];responses=new Map();onFetch=()=>{videos.push(video({paused:false,error:null}));onFetch=null;};assert.equal((await attempt(stats().corsTicket)).reason,"changed");assert.equal(v.loads,0);
v=early();videos=[v];onFetch=()=>{v.src="https://media.example.test/changed.m3u8";onFetch=null;};assert.equal((await attempt(stats().corsTicket)).reason,"changed");assert.equal(v.loads,0);
// Timeout aborts the normal request, never starts the retry.
ctx.setTimeout=(f,ms)=>setTimeout(f,5);const originalFetch=ctx.fetch;
ctx.fetch=(url,opt)=>new Promise((resolve,reject)=>opt.signal.addEventListener("abort",()=>reject(new Error("abort")),{once:true}));
v=early();videos=[v];assert.equal((await attempt(stats().corsTicket)).reason,"timeout");assert.equal(v.loads,0);
ctx.fetch=originalFetch;ctx.setTimeout=setTimeout;
// Background probes: no frame quality, buffer, source, CORS or network reads.
rangeReads=qReads=0;requests=[];assert.equal(msg({type:"khronlive-discard-probe"}).paused,true);
videos.push(video({paused:false,error:null}));assert.equal(msg({type:"khronlive-discard-probe"}).paused,false);
videos=[];assert.equal(msg({type:"khronlive-discard-probe"}),null);
assert.equal(rangeReads,0);assert.equal(qReads,0);assert.equal(requests.length,0);
console.log("PASS: early HTML5 error 4, authorized one-shot VOD CORS, all master renditions, bounds, no credentials or unauthorized retry, no live/DRM/source changes or background traffic");
})().catch(err=>{console.error(err);process.exit(1)});
